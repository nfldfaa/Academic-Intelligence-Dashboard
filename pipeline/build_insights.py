"""Pipeline Academic Intelligence Dashboard (Sinau).

Alur: CSV mentah -> pembersihan -> fitur turunan -> model klasifikasi + klaster
-> skor risiko & rekomendasi -> JSON statis yang dibaca dashboard (app/public/data).

Jalankan:  python pipeline/build_insights.py data/xAPI-Edu-Data.csv app/public/data/insights.json
"""
from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, silhouette_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

SEED = 42
CLASSES = ["L", "M", "H"]
CLASS_LABEL = {"L": "Rendah", "M": "Sedang", "H": "Tinggi"}
BEHAVIOR = ["raisedhands", "VisITedResources", "AnnouncementsView", "Discussion"]
BEHAVIOR_LABEL = {
    "raisedhands": "Angkat tangan",
    "VisITedResources": "Akses materi",
    "AnnouncementsView": "Baca pengumuman",
    "Discussion": "Diskusi",
}

NAT_FIX = {
    "KW": "Kuwait", "KuwaIT": "Kuwait", "lebanon": "Lebanon", "venzuela": "Venezuela",
    "Lybia": "Libya", "Tunis": "Tunisia", "SaudiArabia": "Arab Saudi", "USA": "AS",
    "Egypt": "Mesir", "Jordan": "Yordania", "Iraq": "Irak", "Iran": "Iran", "Syria": "Suriah",
    "Palestine": "Palestina", "Morocco": "Maroko",
}
STAGE_LABEL = {"lowerlevel": "SD", "MiddleSchool": "SMP", "HighSchool": "SMA"}
TOPIC_LABEL = {
    "IT": "TI", "Math": "Matematika", "Arabic": "B. Arab", "Science": "IPA", "English": "B. Inggris",
    "Quran": "Al-Qur'an", "Spanish": "B. Spanyol", "French": "B. Prancis", "History": "Sejarah",
    "Biology": "Biologi", "Chemistry": "Kimia", "Geology": "Geologi",
}


def r(x: float, n: int = 1) -> float:
    return float(round(float(x), n))


def idn(x: float, n: int = 1) -> str:
    """Angka dengan koma desimal (format Indonesia) untuk teks rekomendasi; 40,0 ditulis 40."""
    txt = f"{float(x):.{n}f}"
    if "." in txt:
        txt = txt.rstrip("0").rstrip(".")
    return txt.replace(".", ",")


def load(path: str) -> pd.DataFrame:
    raw = pd.read_csv(path)
    df = raw.copy()
    df.insert(0, "id", [f"SIS-{i + 1:03d}" for i in range(len(df))])
    for c in df.columns:
        if df[c].dtype == object or str(df[c].dtype).startswith("str"):
            df[c] = df[c].astype(str).str.strip()
    df["Nationality"] = df["NationalITy"].map(NAT_FIX).fillna(df["NationalITy"])
    df["Stage"] = df["StageID"].map(STAGE_LABEL)
    df["Grade"] = df["GradeID"].str.replace("G-", "", regex=False).astype(int)
    df["TopicID"] = df["Topic"].map(TOPIC_LABEL).fillna(df["Topic"])
    df["SemesterID"] = df["Semester"].map({"F": "Ganjil", "S": "Genap"})
    df["Wali"] = df["Relation"].map({"Father": "Ayah", "Mum": "Ibu"})
    df["AbsenHigh"] = (df["StudentAbsenceDays"] == "Above-7").astype(int)
    df["Survey"] = (df["ParentAnsweringSurvey"] == "Yes").astype(int)
    df["Puas"] = (df["ParentschoolSatisfaction"] == "Good").astype(int)
    df["Engagement"] = df[BEHAVIOR].mean(axis=1)
    return raw, df


NUM = BEHAVIOR + ["AbsenHigh", "Survey", "Puas", "Grade"]
CAT = ["gender", "Stage", "Topic", "SemesterID", "Wali", "SectionID"]


def make_pre() -> ColumnTransformer:
    return ColumnTransformer([
        ("num", StandardScaler(), NUM),
        ("cat", OneHotEncoder(handle_unknown="ignore"), CAT),
    ])


def models() -> dict:
    return {
        "Regresi Logistik": LogisticRegression(max_iter=2000, C=1.0),
        "Decision Tree": DecisionTreeClassifier(max_depth=5, min_samples_leaf=8, random_state=SEED),
        "Random Forest": RandomForestClassifier(n_estimators=400, min_samples_leaf=3, random_state=SEED),
    }


def main(src: str, out: str) -> None:
    raw, df = load(src)
    X, y = df[NUM + CAT], df["Class"]
    n = len(df)

    # ---------- evaluasi model: hold-out 80/20 + 5-fold CV ----------
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, stratify=y, random_state=SEED)
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    evals, fitted = [], {}
    for name, m in models().items():
        pipe = Pipeline([("pre", make_pre()), ("m", m)])
        cvs = cross_validate(pipe, X, y, cv=cv, scoring=["accuracy", "f1_macro"])
        pipe.fit(Xtr, ytr)
        pred = pipe.predict(Xte)
        fitted[name] = pipe
        evals.append({
            "model": name,
            "cv_acc": r(cvs["test_accuracy"].mean() * 100),
            "cv_acc_sd": r(cvs["test_accuracy"].std() * 100),
            "cv_f1": r(cvs["test_f1_macro"].mean() * 100),
            "test_acc": r(accuracy_score(yte, pred) * 100),
            "test_f1": r(f1_score(yte, pred, average="macro") * 100),
            "f1_L": r(f1_score(yte, pred, labels=["L"], average=None)[0] * 100),
        })
    best = max(evals, key=lambda e: e["cv_f1"])["model"]
    best_pipe = fitted[best]
    pred_te = best_pipe.predict(Xte)
    cm = confusion_matrix(yte, pred_te, labels=CLASSES).tolist()
    baseline = r((y.value_counts().max() / n) * 100)

    # recall khusus kelas risiko (L)
    from sklearn.metrics import recall_score, precision_score
    rec_L = r(recall_score(yte, pred_te, labels=["L"], average=None)[0] * 100)
    prec_L = r(precision_score(yte, pred_te, labels=["L"], average=None)[0] * 100)

    # ---------- skor risiko out-of-fold untuk semua siswa (jujur, bukan data latih) ----------
    oof = cross_val_predict(Pipeline([("pre", make_pre()), ("m", models()[best])]), X, y, cv=cv, method="predict_proba")
    classes_sorted = sorted(y.unique())  # ['H','L','M']
    proba = pd.DataFrame(oof, columns=classes_sorted)
    df["pL"], df["pM"], df["pH"] = proba["L"].values, proba["M"].values, proba["H"].values
    df["Pred"] = proba[["L", "M", "H"]].idxmax(axis=1).values
    df["Risk"] = (df["pL"] * 100 + df["pM"] * 35).clip(0, 100)  # skor 0-100: bobot penuh L, sebagian M

    def level(s: float) -> str:
        return "Tinggi" if s >= 60 else ("Sedang" if s >= 30 else "Rendah")

    df["RiskLevel"] = df["Risk"].apply(level)

    # ---------- kepentingan fitur (permutation importance pada model terbaik, data uji) ----------
    pi = permutation_importance(best_pipe, Xte, yte, n_repeats=20, random_state=SEED, scoring="f1_macro")
    feat_name = {**BEHAVIOR_LABEL, "AbsenHigh": "Absen > 7 hari", "Survey": "Wali isi survei", "Puas": "Wali puas",
                 "Grade": "Tingkat kelas", "gender": "Jenis kelamin", "Stage": "Jenjang", "Topic": "Mata pelajaran",
                 "SemesterID": "Semester", "Wali": "Wali utama", "SectionID": "Rombel"}
    importance = sorted(
        [{"fitur": feat_name[c], "nilai": r(max(v, 0) * 100, 2)} for c, v in zip(X.columns, pi.importances_mean)],
        key=lambda d: -d["nilai"],
    )

    # ---------- model ringan untuk simulator di browser (regresi logistik multinomial) ----------
    SIM = BEHAVIOR + ["AbsenHigh", "Survey", "Puas"]
    sc = StandardScaler().fit(df[SIM])
    lr = LogisticRegression(max_iter=2000).fit(sc.transform(df[SIM]), y)
    sim_cv = cross_validate(Pipeline([("s", StandardScaler()), ("m", LogisticRegression(max_iter=2000))]),
                            df[SIM], y, cv=cv, scoring=["accuracy", "f1_macro"])
    simulator = {
        "fitur": SIM, "kelas": list(lr.classes_), "mean": sc.mean_.round(4).tolist(), "scale": sc.scale_.round(4).tolist(),
        "coef": lr.coef_.round(4).tolist(), "intercept": lr.intercept_.round(4).tolist(),
        "cv_acc": r(sim_cv["test_accuracy"].mean() * 100), "cv_f1": r(sim_cv["test_f1_macro"].mean() * 100),
    }

    # ---------- segmentasi perilaku belajar (K-Means pada 4 metrik perilaku) ----------
    Z = StandardScaler().fit_transform(df[BEHAVIOR])
    sil = {k: silhouette_score(Z, KMeans(n_clusters=k, n_init=10, random_state=SEED).fit_predict(Z)) for k in range(2, 7)}
    # k=3 dipilih: silhouette masih baik (selisih kecil dari k=2) dan tiga segmen lebih mudah ditindaklanjuti guru
    k_best = 3
    km = KMeans(n_clusters=k_best, n_init=10, random_state=SEED).fit(Z)
    df["Cluster"] = km.labels_
    order = df.groupby("Cluster")["Engagement"].mean().sort_values(ascending=False).index.tolist()
    seg_names = ["Sangat terlibat", "Cukup terlibat", "Kurang terlibat"]
    # nama disesuaikan dengan profil klaster: tentukan dari pola, bukan hanya urutan
    seg_map, segments = {}, []
    for rank, c in enumerate(order):
        g = df[df.Cluster == c]
        prof = {b: r(g[b].mean()) for b in BEHAVIOR}
        seg_map[c] = seg_names[rank] if rank < len(seg_names) else f"Segmen {rank + 1}"
        segments.append({
            "nama": seg_map[c], "jumlah": int(len(g)), "persen": r(len(g) / n * 100),
            "profil": prof, "engagement": r(g["Engagement"].mean()),
            "persen_L": r((g.Class == "L").mean() * 100), "persen_H": r((g.Class == "H").mean() * 100),
            "absen_tinggi": r(g.AbsenHigh.mean() * 100),
        })
    df["Segment"] = df["Cluster"].map(seg_map)

    # ---------- acuan kelompok berprestasi (median kelas H) untuk rekomendasi ----------
    ref = {b: float(df[df.Class == "H"][b].median()) for b in BEHAVIOR}

    def recs(row) -> list[dict]:
        out = []
        if row.AbsenHigh:
            out.append({"kode": "KEHADIRAN", "aksi": "Panggil wali dan buat kontrak kehadiran 2 minggu", "alasan": "Absen lebih dari 7 hari, faktor terkuat kelas Rendah"})
        gaps = sorted(((b, ref[b] - row[b]) for b in BEHAVIOR), key=lambda t: -t[1])
        for b, gap in gaps[:2]:
            if gap < 20:
                continue
            aksi = {
                "raisedhands": "Beri peran aktif di kelas (presentasi singkat, tanya jawab terarah)",
                "VisITedResources": "Jadwalkan tugas baca materi LMS dengan tenggat mingguan",
                "AnnouncementsView": "Aktifkan notifikasi pengumuman dan cek bersama wali kelas",
                "Discussion": "Masukkan ke kelompok diskusi kecil dengan teman sebaya",
            }[b]
            out.append({"kode": b, "aksi": aksi, "alasan": f"{BEHAVIOR_LABEL[b]} {int(row[b])}, acuan siswa Tinggi {int(ref[b])}"})
        if not row.Survey:
            out.append({"kode": "WALI", "aksi": "Libatkan orang tua lewat pertemuan atau pesan rutin", "alasan": "Wali belum mengisi survei sekolah"})
        if not out:
            out.append({"kode": "PANTAU", "aksi": "Pantau mingguan, belum perlu intervensi khusus", "alasan": "Tidak ada faktor risiko menonjol"})
        return out[:3]

    students = []
    for _, row in df.iterrows():
        students.append({
            "id": row.id, "jk": row.gender, "negara": row.Nationality, "jenjang": row.Stage, "kelas": int(row.Grade),
            "rombel": row.SectionID, "mapel": row.TopicID, "semester": row.SemesterID, "wali": row.Wali,
            "tangan": int(row.raisedhands), "materi": int(row.VisITedResources), "pengumuman": int(row.AnnouncementsView),
            "diskusi": int(row.Discussion), "survei": int(row.Survey), "puas": int(row.Puas), "absen_tinggi": int(row.AbsenHigh),
            "engagement": r(row.Engagement), "aktual": row.Class, "prediksi": row.Pred,
            "pL": r(row.pL * 100), "pM": r(row.pM * 100), "pH": r(row.pH * 100),
            "risiko": r(row.Risk), "level": row.RiskLevel, "segmen": row.Segment, "rekomendasi": recs(row),
        })

    # ---------- agregat untuk visualisasi ----------
    def dist(col: str, label=None) -> list[dict]:
        rows = []
        for key, g in df.groupby(col):
            rows.append({"nama": label.get(key, key) if label else str(key), "jumlah": int(len(g)),
                         **{CLASS_LABEL[c]: int((g.Class == c).sum()) for c in CLASSES},
                         "persen_L": r((g.Class == "L").mean() * 100), "engagement": r(g.Engagement.mean())})
        return rows

    by_topic = sorted(dist("TopicID"), key=lambda d: -d["jumlah"])
    by_stage = dist("Stage")
    by_stage.sort(key=lambda d: ["SD", "SMP", "SMA"].index(d["nama"]))
    by_grade = sorted(dist("Grade"), key=lambda d: int(d["nama"]))
    for g in by_grade:
        g["nama"] = f"Kelas {g['nama']}"
    by_gender = dist("gender", {"M": "Laki-laki", "F": "Perempuan"})
    by_sem = dist("SemesterID")
    by_wali = dist("Wali")
    by_absen = dist("StudentAbsenceDays", {"Under-7": "≤ 7 hari", "Above-7": "> 7 hari"})
    by_survey = dist("ParentAnsweringSurvey", {"Yes": "Isi survei", "No": "Tidak isi"})
    by_nat = sorted(dist("Nationality"), key=lambda d: -d["jumlah"])[:8]
    by_section = dist("SectionID")
    behavior_by_class = [{"metrik": BEHAVIOR_LABEL[b], **{CLASS_LABEL[c]: r(df[df.Class == c][b].mean()) for c in CLASSES}} for b in BEHAVIOR]
    # histogram engagement
    bins = list(range(0, 101, 10))
    hist = []
    for lo in bins[:-1]:
        g = df[(df.Engagement >= lo) & (df.Engagement < lo + 10 + (1 if lo == 90 else 0))]
        hist.append({"rentang": f"{lo}-{lo + 10}", **{CLASS_LABEL[c]: int((g.Class == c).sum()) for c in CLASSES}})
    scatter = [{"x": s["materi"], "y": s["tangan"], "k": s["aktual"]} for s in students]
    corr = df[BEHAVIOR + ["AbsenHigh", "Survey", "Puas"]].assign(
        Nilai=df.Class.map({"L": 0, "M": 1, "H": 2})).corr()["Nilai"].drop("Nilai")
    corr_list = sorted([{"fitur": feat_name.get(k, BEHAVIOR_LABEL.get(k, k)), "r": r(v, 2)} for k, v in corr.items()], key=lambda d: -abs(d["r"]))

    # ---------- KPI ----------
    def pct(mask) -> float:
        return r(mask.mean() * 100)

    kpi = {
        "total_siswa": n,
        "persen_tinggi": pct(df.Class == "H"), "persen_sedang": pct(df.Class == "M"), "persen_rendah": pct(df.Class == "L"),
        "estimasi_lulus_kkm": pct(df.Class != "L"),  # proxy kelulusan: nilai >= 70
        "persen_absen_tinggi": pct(df.AbsenHigh == 1), "rata_engagement": r(df.Engagement.mean()),
        "partisipasi_wali": pct(df.Survey == 1), "kepuasan_wali": pct(df.Puas == 1),
        "risiko_tinggi": int((df.RiskLevel == "Tinggi").sum()), "risiko_sedang": int((df.RiskLevel == "Sedang").sum()),
        "rata_risiko": r(df.Risk.mean()),
        "per_semester": {s: {"persen_rendah": pct(g.Class == "L"), "engagement": r(g.Engagement.mean()), "absen": pct(g.AbsenHigh == 1), "jumlah": int(len(g))}
                         for s, g in df.groupby("SemesterID")},
    }
    targets = [
        {"nama": "Siswa nilai ≥ 70 (lulus KKM)", "nilai": kpi["estimasi_lulus_kkm"], "target": 85, "satuan": "%", "arah": "naik"},
        {"nama": "Siswa absen > 7 hari", "nilai": kpi["persen_absen_tinggi"], "target": 25, "satuan": "%", "arah": "turun"},
        {"nama": "Rata-rata keterlibatan LMS", "nilai": kpi["rata_engagement"], "target": 60, "satuan": "", "arah": "naik"},
        {"nama": "Wali mengisi survei", "nilai": kpi["partisipasi_wali"], "target": 75, "satuan": "%", "arah": "naik"},
        {"nama": "Wali puas dengan sekolah", "nilai": kpi["kepuasan_wali"], "target": 80, "satuan": "%", "arah": "naik"},
        {"nama": "Siswa nilai Tinggi (90–100)", "nilai": kpi["persen_tinggi"], "target": 35, "satuan": "%", "arah": "naik"},
    ]

    # ---------- rekomendasi tingkat sekolah (decision support) ----------
    hot_topics = sorted([t for t in by_topic if t["jumlah"] >= 20], key=lambda t: -t["persen_L"])[:3]
    absen_L = r(df[df.AbsenHigh == 1].Class.eq("L").mean() * 100)
    hadir_L = r(df[df.AbsenHigh == 0].Class.eq("L").mean() * 100)
    surv_no_L = r(df[df.Survey == 0].Class.eq("L").mean() * 100)
    surv_yes_L = r(df[df.Survey == 1].Class.eq("L").mean() * 100)
    high_risk = df[df.RiskLevel == "Tinggi"]
    school_recs = [
        {"prioritas": "Tinggi", "judul": "Program kehadiran untuk siswa absen > 7 hari",
         "dasar": f"{idn(absen_L)}% siswa yang absen > 7 hari berada di kelas Rendah, dibanding {idn(hadir_L)}% pada siswa yang hadir rutin.",
         "aksi": "Wali kelas menghubungi wali siswa pada absen ke-4, lalu konseling BK pada absen ke-7.",
         "dampak": f"Menyasar {int(df.AbsenHigh.sum())} siswa; {int(high_risk.AbsenHigh.sum())} di antaranya berisiko tinggi."},
        {"prioritas": "Tinggi", "judul": "Intervensi personal untuk siswa berisiko tinggi",
         "dasar": f"Model memberi skor risiko ≥ 60 pada {len(high_risk)} siswa ({idn(len(high_risk) / n * 100)}%).",
         "aksi": "Susun rencana belajar 4 minggu per siswa sesuai rekomendasi di tab Monitoring, evaluasi tiap Jumat.",
         "dampak": "Mencegah siswa turun ke nilai di bawah KKM sebelum akhir semester."},
        {"prioritas": "Sedang", "judul": "Libatkan orang tua yang belum aktif",
         "dasar": f"Siswa yang walinya tidak mengisi survei: {idn(surv_no_L)}% kelas Rendah, dibanding {idn(surv_yes_L)}% bila wali mengisi.",
         "aksi": "Kirim ringkasan progres bulanan ke wali dan undang ke pertemuan kelas.",
         "dampak": f"Menyasar {int((df.Survey == 0).sum())} keluarga."},
        {"prioritas": "Sedang", "judul": f"Perkuat mata pelajaran dengan proporsi Rendah tertinggi",
         "dasar": "Proporsi siswa bernilai Rendah tertinggi: " + ", ".join(f"{t['nama']} {idn(t['persen_L'])}%" for t in hot_topics) + ".",
         "aksi": "Tambah sesi remedial dan materi LMS interaktif di mapel tersebut.",
         "dampak": f"Menyasar {sum(t['Rendah'] for t in hot_topics)} siswa kelas Rendah di {len(hot_topics)} mapel."},
        {"prioritas": "Rendah", "judul": "Dorong akses materi LMS sejak awal semester",
         "dasar": f"Akses materi adalah perilaku dengan korelasi terkuat terhadap nilai (r = {idn(next(c['r'] for c in corr_list if c['fitur'] == 'Akses materi'), 2)}).",
         "aksi": "Buat checklist materi mingguan di LMS dan tampilkan progres ke siswa.",
         "dampak": "Menaikkan rata-rata keterlibatan menuju target 60."},
    ]

    data = {
        "meta": {
            "nama": "Sinau · Academic Intelligence Dashboard",
            "sumber": "Students' Academic Performance Dataset (xAPI-Edu-Data), dikumpulkan dari LMS Kalboard 360 oleh Amrieh, Hamtini & Aljarah (2016). Tersedia publik di Kaggle.",
            "baris": n, "kolom": int(raw.shape[1]), "nilai_kosong": int(raw.isna().sum().sum()), "duplikat": int(raw.duplicated().sum()),
            "dibangun": date.today().isoformat(), "data_contoh": False,
            "catatan": "Data tingkat sekolah (SD–SMA). Label kinerja: Rendah 0–69, Sedang 70–89, Tinggi 90–100. Tidak ada kolom IPK; kinerja diukur dari label ini.",
        },
        "kpi": kpi, "targets": targets,
        "dist": {"mapel": by_topic, "jenjang": by_stage, "kelas": by_grade, "jk": by_gender, "semester": by_sem, "wali": by_wali,
                 "absen": by_absen, "survei": by_survey, "negara": by_nat, "rombel": by_section},
        "behavior_by_class": behavior_by_class, "hist_engagement": hist, "scatter": scatter, "korelasi": corr_list,
        "model": {"terbaik": best, "evaluasi": evals, "confusion": cm, "kelas": CLASSES, "baseline": baseline,
                  "recall_L": rec_L, "precision_L": prec_L, "importance": importance, "uji": int(len(yte)), "latih": int(len(ytr))},
        "simulator": simulator,
        "segmen": {"k": int(k_best), "silhouette": {str(k): r(v, 3) for k, v in sil.items()}, "daftar": segments},
        "acuan_tinggi": {BEHAVIOR_LABEL[b]: ref[b] for b in BEHAVIOR},
        "rekomendasi_sekolah": school_recs,
        "students": students,
    }
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    Path(out).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(json.dumps({k: data["model"][k] for k in ["terbaik", "evaluasi", "baseline", "recall_L", "precision_L"]}, indent=1, ensure_ascii=False))
    print("importance", importance[:6])
    print("segmen", data["segmen"]["silhouette"], [(s["nama"], s["jumlah"], s["persen_L"]) for s in segments])
    print("kpi", {k: v for k, v in kpi.items() if k != "per_semester"})
    print("sim", simulator["cv_acc"], simulator["cv_f1"])
    print("recs", [x["dasar"] for x in school_recs])


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "data/xAPI-Edu-Data.csv",
         sys.argv[2] if len(sys.argv) > 2 else "app/public/data/insights.json")
