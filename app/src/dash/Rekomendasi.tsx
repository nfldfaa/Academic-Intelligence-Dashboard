/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { ArrowRightIcon, CheckIcon, DownloadSimpleIcon, LightbulbIcon, ListChecksIcon, RocketLaunchIcon, SlidersHorizontalIcon } from "@phosphor-icons/react";
import { downloadCSV, store, useData, type Student } from "../lib";
import { contributions, factorLabel, fromStudent, predict, programImpact, riskScore, type ProgramOn, type SimInput } from "../predict";
import { StudentDetail } from "./Monitoring";
import { DataTable } from "./table";
import { Badge, KELAS, num, PageHead, Panel, riskStatus, Seg } from "./ui";

const DONE_KEY = "sinau_rec_done";
const prioStatus = (p: string) => (p === "Tinggi" ? "kritis" : p === "Sedang" ? "waspada" : "info");
const levelOf = (r: number) => (r >= 60 ? "Tinggi" : r >= 30 ? "Sedang" : "Rendah");

function Range({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <input type="range" className="rng" min={0} max={100} value={value} aria-label={label} style={{ ["--p" as any]: `${value}%` }} onChange={(e) => onChange(Number(e.target.value))} />
  );
}

export default function Rekomendasi() {
  const { data } = useData();
  const recs = data.rekomendasi;
  const cats = useMemo(() => ["Semua", ...new Set(recs.map((r: any) => r.kategori))] as string[], [recs]);
  const [cat, setCat] = useState("Semua");
  const [done, setDone] = useState<string[]>(() => {
    try {
      return JSON.parse(store.get(DONE_KEY) || "[]");
    } catch {
      return [];
    }
  });
  useEffect(() => {
    store.set(DONE_KEY, JSON.stringify(done));
  }, [done]);
  const list = recs.filter((r: any) => cat === "Semua" || r.kategori === cat);
  const tinggi = recs.filter((r: any) => r.prioritas === "Tinggi").length;

  return (
    <>
      <PageHead
        icon={<LightbulbIcon size={14} weight="fill" />}
        kicker="Decision Support"
        judul="Rekomendasi keputusan"
        desc={`${recs.length} rekomendasi dari hasil analisis, ${tinggi} prioritas tinggi. Setiap rekomendasi menyebut bukti datanya dan perkiraan dampaknya. ${done.length} sudah ditandai selesai.`}
      />
      <Simulator />
      <Panel
        title="Daftar rekomendasi"
        sub="Urut dari skor prioritas tertinggi"
        icon={<LightbulbIcon size={18} />}
        right={<Seg label="Filter kategori" value={cat} onChange={setCat} options={cats.map((c) => ({ value: c, label: c }))} />}
        note="Skor prioritas = bobot kategori × (siswa risiko tinggi yang dijangkau ÷ semua siswa risiko tinggi) × 100. Bobot: kehadiran 1,0; intervensi siswa 0,95; keterlibatan LMS 0,85; peran orang tua 0,75; mata pelajaran 0,7. Perkiraan dampak mengasumsikan program berhasil penuh. Tanda selesai disimpan di browser ini saja."
      >
        <div style={{ display: "grid", gap: 12 }}>
          {list.map((r: any) => {
            const isDone = done.includes(r.id);
            return (
              <article key={r.id} className={`rec ${r.prioritas === "Tinggi" ? "hi" : ""} ${isDone ? "done" : ""}`}>
                <div className="rk">{r.id.slice(1)}</div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                    <Badge status={prioStatus(r.prioritas)} icon={false}>Prioritas {r.prioritas.toLowerCase()}</Badge>
                    <span className="code" style={{ textTransform: "uppercase", letterSpacing: ".08em", fontSize: 10.5 }}>{r.kategori} · skor {num(r.skor)}</span>
                  </div>
                  <h4>{r.judul}</h4>
                  <p className="why">{r.alasan}</p>
                  <p className="act"><ArrowRightIcon size={14} weight="bold" /><span>{r.tindakan}</span></p>
                </div>
                <div className="side-col">
                  <div className="impact"><span>Perkiraan dampak</span>{r.dampak}</div>
                  <button className="btn-s" onClick={() => setDone(isDone ? done.filter((d) => d !== r.id) : [...done, r.id])} aria-pressed={isDone}>
                    <CheckIcon size={14} weight="bold" /> {isDone ? "Sudah ditindaklanjuti" : "Tandai selesai"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </Panel>
      <Program />
      <Intervensi />
    </>
  );
}

const CONTOH: Record<string, SimInput> = {
  risiko: { raisedhands: 20, VisITedResources: 25, AnnouncementsView: 15, Discussion: 30, AbsenHigh: 1, Survey: 0, Puas: 0 },
  prestasi: { raisedhands: 70, VisITedResources: 80, AnnouncementsView: 55, Discussion: 55, AbsenHigh: 0, Survey: 1, Puas: 1 },
};

function Simulator() {
  const { data } = useData();
  const sim = data.simulator;
  const acuan = data.acuan_tinggi;
  const top: Student[] = useMemo(() => [...data.students].sort((a: Student, b: Student) => b.risiko - a.risiko).slice(0, 30), [data]);
  const [from, setFrom] = useState("risiko");
  const [x, setX] = useState<SimInput>(CONTOH.risiko);
  const set = (k: keyof SimInput, v: number) => setX((s) => ({ ...s, [k]: v }));
  const pick = (v: string) => {
    setFrom(v);
    if (CONTOH[v]) return setX(CONTOH[v]);
    const s = data.students.find((t: Student) => t.id === v);
    if (s) setX(fromStudent(s));
  };
  const p = predict(sim, x);
  const risk = riskScore(p);
  const lvl = levelOf(risk);
  const label = (Object.entries(p) as [string, number][]).sort((a, b) => b[1] - a[1])[0][0] as "L" | "M" | "H";
  const contrib = contributions(sim, x).filter((c) => c.nilai > 0.05);
  // saran: hanya faktor yang memang masih di bawah acuan yang diubah
  const changes: string[] = [];
  const safer: SimInput = { ...x };
  if (x.AbsenHigh === 1) {
    safer.AbsenHigh = 0;
    changes.push("tekan absen ke 7 hari atau kurang");
  }
  const lifts: string[] = [];
  ([["VisITedResources", "Akses materi", "akses materi"], ["raisedhands", "Angkat tangan", "angkat tangan"], ["AnnouncementsView", "Baca pengumuman", "baca pengumuman"], ["Discussion", "Diskusi", "diskusi"]] as [keyof SimInput, string, string][]).forEach(([k, a, t]) => {
    if (x[k] < acuan[a]) {
      safer[k] = acuan[a];
      lifts.push(`${t} ke ${acuan[a]}`);
    }
  });
  if (lifts.length) changes.push(`naikkan ${lifts.join(", ")} (acuan siswa Tinggi)`);
  if (x.Survey === 0) {
    safer.Survey = 1;
    changes.push("ajak wali mengisi survei sekolah");
  }
  const saferRisk = riskScore(predict(sim, safer));
  const picked: Student | undefined = CONTOH[from] ? undefined : data.students.find((t: Student) => t.id === from);
  const color = `var(--${lvl === "Tinggi" ? "bad" : lvl === "Sedang" ? "warn" : "good"})`;

  return (
    <Panel title="Simulasi keputusan (what-if)" sub={`Ubah aktivitas dan kondisi siswa, model langsung menghitung skor risiko. Regresi logistik 7 faktor, akurasi CV ${num(sim.cv_acc, 1)}%.`} icon={<SlidersHorizontalIcon size={18} />}>
      <div className="sim">
        <div className="fgrid">
          <label className="f full">
            Mulai dari
            <select className="select" value={from} onChange={(e) => pick(e.target.value)}>
              <option value="risiko">Contoh siswa berisiko</option>
              <option value="prestasi">Contoh siswa berprestasi</option>
              <optgroup label="30 siswa dengan skor risiko tertinggi">
                {top.map((s) => <option key={s.id} value={s.id}>{s.id} · {s.jenjang} {s.kelas}{s.rombel} · {s.mapel} · skor {num(s.risiko)}</option>)}
              </optgroup>
            </select>
          </label>
          {([["raisedhands", "Angkat tangan"], ["VisITedResources", "Akses materi"], ["AnnouncementsView", "Baca pengumuman"], ["Discussion", "Ikut diskusi"]] as [keyof SimInput, string][]).map(([k, n]) => (
            <label className="f" key={k}>
              <span>{n}: <span className="val">{x[k]}</span> <span style={{ color: "var(--text-3)" }}>· acuan {acuan[n === "Ikut diskusi" ? "Diskusi" : n]}</span></span>
              <Range value={x[k]} onChange={(v) => set(k, v)} label={n} />
            </label>
          ))}
          <label className="f">
            Kehadiran
            <select className="select" value={x.AbsenHigh} onChange={(e) => set("AbsenHigh", Number(e.target.value))}>
              <option value={0}>Absen 7 hari atau kurang</option>
              <option value={1}>Absen lebih dari 7 hari</option>
            </select>
          </label>
          <label className="f">
            Wali isi survei sekolah
            <select className="select" value={x.Survey} onChange={(e) => set("Survey", Number(e.target.value))}>
              <option value={1}>Ya</option>
              <option value={0}>Tidak</option>
            </select>
          </label>
          <label className="f full">
            Kepuasan wali terhadap sekolah
            <select className="select" value={x.Puas} onChange={(e) => set("Puas", Number(e.target.value))}>
              <option value={1}>Puas</option>
              <option value={0}>Kurang puas</option>
            </select>
          </label>
        </div>
        <div className="gauge" aria-live="polite">
          <span className="lbl">Skor risiko</span>
          <span className="v" style={{ color }}>{num(risk)}</span>
          <span><Badge status={riskStatus(lvl)}>Risiko {lvl.toLowerCase()}</Badge></span>
          {picked && (
            <span style={{ fontSize: 12.5, opacity: 0.8 }}>
              Skor {picked.id} di model utama: {num(picked.risiko)}. Simulator memakai 7 faktor yang bisa diubah, jadi angkanya bisa sedikit berbeda.
            </span>
          )}
          <div className="meter" style={{ marginTop: 4 }}><i style={{ width: `${risk}%`, background: color }} /></div>
          <div style={{ fontSize: 13, marginTop: 6 }}>
            <span className="lbl">Prediksi label: {KELAS[label]}</span>
            <ul>
              {(["H", "M", "L"] as const).map((k) => <li key={k}>Peluang {KELAS[k]}: {num(p[k])}%</li>)}
            </ul>
          </div>
          {contrib.length > 0 && (
            <div style={{ fontSize: 13 }}>
              <span className="lbl">Faktor terbesar yang menaikkan risiko</span>
              <ul>
                {contrib.slice(0, 3).map((c) => <li key={c.fitur}>{factorLabel(c)}</li>)}
              </ul>
            </div>
          )}
          <div className="advice">
            <b>Saran: </b>
            {lvl === "Rendah" && risk - saferRisk <= 5
              ? "kombinasi ini sudah termasuk aman. Pertahankan pola belajarnya."
              : changes.length && risk - saferRisk > 5
                ? `${changes.join(", ")}. Skor risiko diperkirakan turun ke ${num(saferRisk)} (${levelOf(saferRisk).toLowerCase()}).`
                : risk >= 60
                  ? "aktivitas dan kehadiran sudah di atas acuan, tetapi risiko tetap tinggi. Libatkan orang tua dan jadwalkan konseling BK."
                  : "aktivitas dan kehadiran sudah di atas acuan. Pantau tiap minggu supaya risikonya tidak naik."}
          </div>
        </div>
      </div>
    </Panel>
  );
}

const PROGRAMS = [
  { k: "hadir", t: "Program kehadiran", d: "Siswa yang absen lebih dari 7 hari berhasil ditekan ke 7 hari atau kurang" },
  { k: "wali", t: "Pelibatan orang tua", d: "Wali yang belum aktif mulai mengisi survei sekolah" },
  { k: "materi", t: "Checklist materi LMS", d: "Akses materi naik 20 poin untuk siswa di bawah 50" },
] as const;

function Program() {
  const { data } = useData();
  const [on, setOn] = useState<ProgramOn>({ hadir: true, wali: false, materi: false });
  const scen = useMemo(() => programImpact(data.simulator, data.students, on), [data, on]);
  const drop = scen.before - scen.after;
  return (
    <Panel title="Simulasi dampak program" sub="Pilih program sekolah, lalu lihat perkiraan jumlah siswa risiko tinggi sebelum dan sesudah" icon={<RocketLaunchIcon size={18} />}
      note="Sebelum memakai skor model utama. Sesudah menambahkan perubahan skor dari model simulator, dengan asumsi program berhasil penuh. Angka ini alat bantu diskusi, bukan janji hasil.">
      <div className="sim">
        <div style={{ display: "grid", gap: 10, alignContent: "start" }}>
          {PROGRAMS.map((p) => (
            <button key={p.k} className="stat kpi-card" aria-pressed={on[p.k as keyof ProgramOn]} onClick={() => setOn({ ...on, [p.k]: !on[p.k as keyof ProgramOn] })} style={{ minHeight: 0 }}>
              <div className="top">
                <span className="lbl">{p.t}</span>
                <span className="ic">{on[p.k as keyof ProgramOn] ? <CheckIcon size={16} weight="bold" /> : null}</span>
              </div>
              <span className="d" style={{ textAlign: "left" }}>{p.d}</span>
            </button>
          ))}
        </div>
        <div className="gauge" aria-live="polite">
          <span className="lbl">Siswa risiko tinggi</span>
          <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <div><div className="lbl">Sebelum</div><span className="v">{scen.before}</span></div>
            <ArrowRightIcon size={28} />
            <div><div className="lbl">Sesudah</div><span className="v" style={{ color: drop > 0 ? "var(--good)" : undefined }}>{scen.after}</span></div>
          </div>
          <div className="meter" style={{ marginTop: 4 }}><i style={{ width: `${(scen.after / Math.max(1, scen.before)) * 100}%`, background: "var(--accent)" }} /></div>
          <div className="advice">
            {drop > 0 ? <><b>{drop} siswa</b> diperkirakan keluar dari risiko tinggi, turun {num((drop / Math.max(1, scen.before)) * 100)}%.</> : "Pilih minimal satu program."}
          </div>
        </div>
      </div>
    </Panel>
  );
}

const ACTIONS: Record<string, string> = {
  KEHADIRAN: "Kehadiran", raisedhands: "Partisipasi kelas", VisITedResources: "Akses materi",
  AnnouncementsView: "Pengumuman", Discussion: "Diskusi", WALI: "Pelibatan wali",
};

function Intervensi() {
  const { data } = useData();
  const [sel, setSel] = useState<Student | null>(null);
  const rows: Student[] = useMemo(() => data.students.filter((s: Student) => s.level === "Tinggi").sort((a: Student, b: Student) => b.risiko - a.risiko), [data]);
  return (
    <Panel title="Daftar intervensi siswa" sub={`${rows.length} siswa risiko tinggi, urut dari skor tertinggi. Klik ID untuk profil lengkap.`} icon={<ListChecksIcon size={18} />}
      right={
        <button className="btn-s" onClick={() => downloadCSV("sinau-daftar-intervensi.csv", rows.map((s) => ({
          id: s.id, jenjang: s.jenjang, kelas: `${s.kelas}${s.rombel}`, mapel: s.mapel, skor_risiko: Math.round(s.risiko),
          tindakan_1: s.rekomendasi[0]?.aksi ?? "", alasan_1: s.rekomendasi[0]?.alasan ?? "", tindakan_2: s.rekomendasi[1]?.aksi ?? "", tindakan_3: s.rekomendasi[2]?.aksi ?? "",
        })))}>
          <DownloadSimpleIcon size={16} /> Unduh CSV
        </button>
      }
      note={`Tindakan dipilih dari faktor terlemah tiap siswa dibanding median siswa bernilai Tinggi (${Object.entries(data.acuan_tinggi).map(([k, v]) => `${k.toLowerCase()} ${v}`).join(", ")}).`}>
      <DataTable
        rows={rows}
        rowKey={(s) => s.id}
        pageSize={10}
        maxHeight="none"
        search={(s) => `${s.id} ${s.mapel}`}
        searchLabel="Cari ID atau mapel"
        filters={[{ label: "Tindakan", options: Object.entries(ACTIONS).map(([value, label]) => ({ value, label })), test: (s, v) => s.rekomendasi.some((r) => r.kode === v) }]}
        cols={[
          { key: "id", label: "Siswa", sort: (s) => s.id, render: (s) => <button className="link" style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }} onClick={() => setSel(s)}>{s.id}</button> },
          { key: "kelas", label: "Kelas", nowrap: true, render: (s) => `${s.jenjang} ${s.kelas}${s.rombel} · ${s.mapel}` },
          { key: "risiko", label: "Skor", num: true, sort: (s) => s.risiko, render: (s) => <b>{num(s.risiko)}</b> },
          { key: "aksi", label: "Tindakan utama", render: (s) => <span style={{ whiteSpace: "normal" }}>{s.rekomendasi[0].aksi}</span> },
          { key: "alasan", label: "Alasan", render: (s) => <span className="muted" style={{ whiteSpace: "normal", fontSize: 13 }}>{s.rekomendasi[0].alasan}</span> },
          { key: "lain", label: "Lainnya", num: true, render: (s) => (s.rekomendasi.length > 1 ? `+${s.rekomendasi.length - 1}` : "–") },
        ]}
      />
      <StudentDetail s={sel} acuan={data.acuan_tinggi} onClose={() => setSel(null)} />
    </Panel>
  );
}
