import { useMemo, useState } from "react";
import { ArrowRightIcon, DownloadSimpleIcon, FlagIcon, InfoIcon } from "@phosphor-icons/react";
import { Card, downloadCSV, fmt, LevelBadge, PageHead, useData, type Student } from "../lib";
import { fromStudent, predict, riskScore } from "../predict";
import { StudentDetail } from "./Monitoring";

type Rec = { prioritas: string; judul: string; dasar: string; aksi: string; dampak: string };
const PROGRAMS = [
  { k: "hadir", t: "Program kehadiran", d: "Siswa yang absen > 7 hari berhasil ditekan ke ≤ 7 hari" },
  { k: "wali", t: "Pelibatan orang tua", d: "Wali yang belum aktif mulai mengisi survei sekolah" },
  { k: "materi", t: "Checklist materi LMS", d: "Akses materi naik 20 poin untuk siswa di bawah 50" },
] as const;
const ACTIONS: Record<string, string> = {
  Semua: "Semua tindakan", KEHADIRAN: "Kehadiran", raisedhands: "Partisipasi kelas", VisITedResources: "Akses materi",
  AnnouncementsView: "Pengumuman", Discussion: "Diskusi", WALI: "Pelibatan wali",
};

export default function Rekomendasi() {
  const { data } = useData();
  const [on, setOn] = useState<Record<string, boolean>>({ hadir: true, wali: false, materi: false });
  const [act, setAct] = useState("Semua");
  const [sel, setSel] = useState<Student | null>(null);
  const students: Student[] = data.students;

  // Sebelum = skor model utama. Sesudah = skor itu ditambah perubahan yang dihitung model simulator untuk skenario program.
  const scen = useMemo(() => {
    let before = 0;
    let after = 0;
    students.forEach((s) => {
      const x = fromStudent(s);
      const simBefore = riskScore(predict(data.simulator, x));
      if (on.hadir) x.AbsenHigh = 0;
      if (on.wali) x.Survey = 1;
      if (on.materi && x.VisITedResources < 50) x.VisITedResources = Math.min(100, x.VisITedResources + 20);
      const simAfter = riskScore(predict(data.simulator, x));
      const a = Math.max(0, Math.min(100, s.risiko + (simAfter - simBefore)));
      if (s.risiko >= 60) before++;
      if (a >= 60) after++;
    });
    return { before, after };
  }, [students, data, on]);

  const priority = useMemo(
    () => students.filter((s) => s.level === "Tinggi" && (act === "Semua" || s.rekomendasi.some((r) => r.kode === act))).sort((a, b) => b.risiko - a.risiko),
    [students, act],
  );

  const drop = scen.before - scen.after;
  return (
    <div className="g">
      <PageHead
        eyebrow="Komponen 6 · Decision Support / Recommendation"
        title="Rekomendasi dan dukungan keputusan"
        desc="Rekomendasi tingkat sekolah dari pola data, simulasi dampak program, dan daftar intervensi per siswa yang siap dibagikan ke wali kelas."
      />

      <div className="g-12">
        {data.rekomendasi_sekolah.map((r: Rec, i: number) => (
          <Card className={i < 2 ? "c6" : "c4"} key={r.judul}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 10 }}>
              <span className={`badge ${r.prioritas === "Tinggi" ? "bad" : r.prioritas === "Sedang" ? "mid" : "ok"}`} style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
                <FlagIcon size={12} weight="fill" /> Prioritas {r.prioritas.toLowerCase()}
              </span>
              <span className="faint sm">#{i + 1}</span>
            </div>
            <h3 style={{ fontSize: 19, marginBottom: 8 }}>{r.judul}</h3>
            <p className="muted sm" style={{ marginBottom: 10 }}><b style={{ fontWeight: 500, color: "var(--ink)" }}>Dasar data:</b> {r.dasar}</p>
            <p className="sm" style={{ marginBottom: 10 }}><b style={{ fontWeight: 500 }}>Tindakan:</b> {r.aksi}</p>
            <p className="faint sm">{r.dampak}</p>
          </Card>
        ))}
      </div>

      <Card className="grad" title={<span style={{ color: "#fff" }}>Simulasi dampak program</span>} sub={<span style={{ color: "rgba(255,255,255,.88)" }}>Pilih program, lalu lihat estimasi jumlah siswa berisiko tinggi sebelum dan sesudah.</span>}>
        <div className="g-12" style={{ alignItems: "center" }}>
          <div className="c7" style={{ display: "grid", gap: 10 }}>
            {PROGRAMS.map((p) => (
              <label key={p.k} style={{ display: "flex", gap: 12, alignItems: "center", padding: "12px 16px", borderRadius: 18, background: on[p.k] ? "rgba(255,255,255,.26)" : "rgba(255,255,255,.1)", cursor: "pointer", border: "1px solid rgba(255,255,255,.35)" }}>
                <input type="checkbox" checked={on[p.k]} onChange={(e) => setOn({ ...on, [p.k]: e.target.checked })} style={{ width: 18, height: 18, accentColor: "#fff" }} />
                <span><b style={{ fontWeight: 500 }}>{p.t}</b><br /><span className="sm" style={{ opacity: 0.9 }}>{p.d}</span></span>
              </label>
            ))}
          </div>
          <div className="c5" style={{ textAlign: "center" }}>
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 18 }}>
              <div><div className="sm" style={{ opacity: 0.88 }}>Sebelum</div><div className="num" style={{ fontSize: 56, fontWeight: 500, letterSpacing: "-.04em" }}>{scen.before}</div></div>
              <ArrowRightIcon size={28} />
              <div><div className="sm" style={{ opacity: 0.88 }}>Sesudah</div><div className="num" style={{ fontSize: 56, fontWeight: 500, letterSpacing: "-.04em" }}>{scen.after}</div></div>
            </div>
            <p style={{ marginTop: 8 }}>{drop > 0 ? `Estimasi ${drop} siswa keluar dari risiko tinggi (turun ${fmt((drop / Math.max(1, scen.before)) * 100, 0)}%).` : "Pilih minimal satu program."}</p>
          </div>
        </div>
        <p className="xs" style={{ marginTop: 16, opacity: 0.85 }}>Sebelum memakai skor model utama. Sesudah menambahkan perubahan skor yang dihitung model simulator (regresi logistik 7 fitur), dengan asumsi program berhasil penuh. Angka ini alat bantu diskusi, bukan janji hasil.</p>
      </Card>

      <Card
        title="Daftar intervensi prioritas"
        sub={`${priority.length} siswa risiko tinggi${act !== "Semua" ? ` dengan tindakan "${ACTIONS[act]}"` : ""}, urut dari skor tertinggi`}
        action={
          <button className="btn btn-ghost btn-sm" onClick={() => downloadCSV("sinau-daftar-intervensi.csv", priority.map((s) => ({
            id: s.id, jenjang: s.jenjang, kelas: `${s.kelas}${s.rombel}`, mapel: s.mapel, skor_risiko: Math.round(s.risiko),
            tindakan_1: s.rekomendasi[0]?.aksi ?? "", alasan_1: s.rekomendasi[0]?.alasan ?? "", tindakan_2: s.rekomendasi[1]?.aksi ?? "", tindakan_3: s.rekomendasi[2]?.aksi ?? "",
          })))}>
            <DownloadSimpleIcon size={16} /> Unduh CSV
          </button>
        }
      >
        <div className="filters" style={{ marginBottom: 14 }}>
          <div className="seg" role="group" aria-label="Jenis tindakan">
            {Object.keys(ACTIONS).map((k) => <button key={k} className={act === k ? "on" : ""} onClick={() => setAct(k)} aria-pressed={act === k}>{ACTIONS[k]}</button>)}
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Kelas</th><th>Skor</th><th>Tindakan 1</th><th className="hide-md">Alasan</th><th className="hide-md">Tindakan lain</th></tr></thead>
            <tbody>
              {priority.slice(0, 20).map((s) => (
                <tr key={s.id} onClick={() => setSel(s)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setSel(s)}>
                  <td><b style={{ fontWeight: 500 }}>{s.id}</b></td>
                  <td>{s.jenjang} {s.kelas}{s.rombel}</td>
                  <td><span className="num">{Math.round(s.risiko)}</span> <LevelBadge level={s.level} /></td>
                  <td style={{ whiteSpace: "normal", minWidth: 240 }}>{s.rekomendasi[0].aksi}</td>
                  <td className="hide-md muted sm" style={{ whiteSpace: "normal", minWidth: 200 }}>{s.rekomendasi[0].alasan}</td>
                  <td className="hide-md faint sm">{s.rekomendasi.length - 1} lainnya</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {priority.length > 20 && <p className="faint sm" style={{ marginTop: 10 }}>Menampilkan 20 teratas. Unduh CSV untuk daftar lengkap {priority.length} siswa.</p>}
        <div className="callout" style={{ marginTop: 16 }}>
          <InfoIcon size={18} />
          <span>Tindakan dipilih dari faktor terlemah tiap siswa dibanding median siswa bernilai Tinggi (acuan: {Object.entries(data.acuan_tinggi).map(([k, v]) => `${k} ${v}`).join(", ")}).</span>
        </div>
      </Card>
      {sel && <StudentDetail s={sel} acuan={data.acuan_tinggi} onClose={() => setSel(null)} />}
    </div>
  );
}
