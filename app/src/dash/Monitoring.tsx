import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDownIcon, ArrowUpIcon, DownloadSimpleIcon, LightbulbIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { Card, ClassBadge, downloadCSV, fmt, LevelBadge, PageHead, useData, type Student } from "../lib";

type SortKey = "risiko" | "engagement" | "id" | "tangan" | "materi";
const PAGE = 12;

export function StudentDetail({ s, onClose, acuan }: { s: Student; onClose: () => void; acuan: Record<string, number> }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const acts: [string, number][] = [["Angkat tangan", s.tangan], ["Akses materi", s.materi], ["Baca pengumuman", s.pengumuman], ["Diskusi", s.diskusi]];
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className="drawer-panel" role="dialog" aria-modal="true" aria-label={`Profil ${s.id}`}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
          <div>
            <span className="eyebrow">Profil siswa</span>
            <h2 style={{ fontSize: 28 }}>{s.id}</h2>
            <p className="muted sm">{s.jenjang} kelas {s.kelas} · rombel {s.rombel} · {s.mapel} · semester {s.semester}</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Tutup"><XIcon size={16} /></button>
        </div>

        <div className="card grad" style={{ margin: "18px 0", padding: 20, borderRadius: 24 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end" }}>
            <div>
              <div className="sm" style={{ opacity: 0.9 }}>Skor risiko</div>
              <div className="num" style={{ fontSize: 52, fontWeight: 500, letterSpacing: "-.04em", lineHeight: 1 }}>{Math.round(s.risiko)}</div>
            </div>
            <span className="chip glass">Level {s.level}</span>
          </div>
          <div className="sm" style={{ marginTop: 10, opacity: 0.92 }}>Segmen: {s.segmen} · Nilai aktual <b style={{ fontWeight: 600 }}>{({ L: "Rendah", M: "Sedang", H: "Tinggi" })[s.aktual]}</b></div>
        </div>

        <h4 style={{ fontSize: 15, marginBottom: 6 }}>Peluang tiap label nilai</h4>
        <p className="faint xs" style={{ marginBottom: 6 }}>Dihitung dengan validasi silang, jadi model tidak melihat data siswa ini saat dilatih.</p>
        {([["Tinggi", s.pH], ["Sedang", s.pM], ["Rendah", s.pL]] as [string, number][]).map(([n, v]) => (
          <div className="prob" key={n}>
            <span className="muted">{n}</span>
            <div className="progress"><span style={{ width: `${v}%` }} /></div>
            <span className="num" style={{ textAlign: "right" }}>{fmt(v, 0)}%</span>
          </div>
        ))}

        <h4 style={{ fontSize: 15, margin: "18px 0 6px" }}>Aktivitas LMS dibanding acuan siswa Tinggi</h4>
        {acts.map(([n, v]) => (
          <div className="prob" key={n} style={{ gridTemplateColumns: "118px 1fr 48px" }}>
            <span className="muted">{n}</span>
            <div className="progress"><span style={{ width: `${v}%` }} /><i style={{ left: `${acuan[n]}%` }} /></div>
            <span className="num" style={{ textAlign: "right" }}>{v}</span>
          </div>
        ))}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "12px 0 18px" }}>
          <span className={`badge ${s.absen_tinggi ? "bad" : "ok"}`}>Absen {s.absen_tinggi ? "> 7 hari" : "≤ 7 hari"}</span>
          <span className={`badge ${s.survei ? "ok" : "mid"}`}>Wali {s.survei ? "isi survei" : "belum isi survei"}</span>
          <span className={`badge ${s.puas ? "ok" : "mid"}`}>Wali {s.puas ? "puas" : "kurang puas"}</span>
          <span className="badge ok">Wali utama: {s.wali}</span>
        </div>

        <h4 style={{ fontSize: 15, marginBottom: 10 }}>Rekomendasi tindakan</h4>
        {s.rekomendasi.map((r) => (
          <div className="rec-item" key={r.kode}>
            <span className="ic"><LightbulbIcon size={16} weight="fill" /></span>
            <div>
              <b style={{ fontWeight: 500 }}>{r.aksi}</b>
              <div className="muted sm">{r.alasan}</div>
            </div>
          </div>
        ))}
      </aside>
    </>
  );
}

export default function Monitoring() {
  const { data } = useData();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [level, setLevel] = useState("Semua");
  const [jenjang, setJenjang] = useState("Semua");
  const [mapel, setMapel] = useState("Semua");
  const [aktual, setAktual] = useState("Semua");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "risiko", dir: -1 });
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Student | null>(null);

  useEffect(() => {
    const p = params.get("q") ?? "";
    setQ(p);
    if (p) {
      const hit = data.students.find((s: Student) => s.id.toLowerCase() === p.toLowerCase());
      if (hit) setSel(hit);
    }
  }, [params, data]);

  const mapels = useMemo(() => ["Semua", ...new Set<string>(data.students.map((s: Student) => s.mapel))].sort(), [data]);
  const rows: Student[] = useMemo(() => {
    const t = q.trim().toLowerCase();
    return data.students
      .filter((s: Student) =>
        (!t || s.id.toLowerCase().includes(t) || s.mapel.toLowerCase().includes(t) || s.negara.toLowerCase().includes(t)) &&
        (level === "Semua" || s.level === level) && (jenjang === "Semua" || s.jenjang === jenjang) &&
        (mapel === "Semua" || s.mapel === mapel) && (aktual === "Semua" || s.aktual === aktual))
      .sort((a: Student, b: Student) => (a[sort.k] > b[sort.k] ? 1 : a[sort.k] < b[sort.k] ? -1 : 0) * sort.dir);
  }, [data, q, level, jenjang, mapel, aktual, sort]);
  useEffect(() => setPage(0), [q, level, jenjang, mapel, aktual, sort]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const view = rows.slice(page * PAGE, page * PAGE + PAGE);
  const counts = { Tinggi: 0, Sedang: 0, Rendah: 0 } as Record<string, number>;
  rows.forEach((s) => (counts[s.level] += 1));
  const acc = rows.length ? (rows.filter((s) => s.aktual === s.prediksi).length / rows.length) * 100 : 0;

  const th = (k: SortKey, label: string) => (
    <th aria-sort={sort.k === k ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
      <button onClick={() => setSort((s) => ({ k, dir: s.k === k ? (-s.dir as 1 | -1) : -1 }))}>
        {label} {sort.k === k && (sort.dir === 1 ? <ArrowUpIcon size={12} /> : <ArrowDownIcon size={12} />)}
      </button>
    </th>
  );

  const exportRows = () =>
    downloadCSV(`sinau-monitoring-${rows.length}-siswa.csv`, rows.map((s) => ({
      id: s.id, jenjang: s.jenjang, kelas: s.kelas, rombel: s.rombel, mapel: s.mapel, semester: s.semester,
      skor_risiko: Math.round(s.risiko), level_risiko: s.level, nilai_aktual: s.aktual, prediksi: s.prediksi,
      keterlibatan: s.engagement, absen_lebih_7: s.absen_tinggi ? "ya" : "tidak", rekomendasi_utama: s.rekomendasi[0].aksi,
    })));

  return (
    <div className="g">
      <PageHead
        eyebrow="Komponen 4 · Data Monitoring"
        title="Pemantauan setiap siswa"
        desc="Skor risiko 0–100 menggabungkan peluang nilai Rendah (bobot penuh) dan Sedang (bobot 0,35). Klik baris untuk melihat profil dan rekomendasi."
        right={<button className="btn btn-ghost btn-sm" onClick={exportRows}><DownloadSimpleIcon size={16} /> Unduh CSV ({rows.length})</button>}
      />
      <div className="g-12">
        {(["Tinggi", "Sedang", "Rendah"] as const).map((l) => (
          <Card className="c4 kpi" key={l}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span className="l">Risiko {l.toLowerCase()}</span>
              <LevelBadge level={l} />
            </div>
            <div className="v num">{counts[l]}<small>siswa</small></div>
            <div className="faint sm">{l === "Tinggi" ? "Skor ≥ 60" : l === "Sedang" ? "Skor 30–59" : "Skor < 30"} · dari {rows.length} yang tampil</div>
          </Card>
        ))}
      </div>

      <Card>
        <div className="filters" style={{ marginBottom: 14 }}>
          <div className="search" style={{ minWidth: 220, flex: "1 1 220px", height: 38 }}>
            <MagnifyingGlassIcon size={15} className="faint" />
            <input placeholder="Cari ID, mapel, atau negara" value={q} onChange={(e) => { setQ(e.target.value); if (params.get("q")) setParams({}); }} aria-label="Cari di tabel" />
          </div>
          <div className="seg" role="group" aria-label="Level risiko">
            {["Semua", "Tinggi", "Sedang", "Rendah"].map((o) => <button key={o} className={level === o ? "on" : ""} onClick={() => setLevel(o)} aria-pressed={level === o}>{o}</button>)}
          </div>
          <select className="select" value={jenjang} onChange={(e) => setJenjang(e.target.value)} aria-label="Jenjang">
            {["Semua", "SD", "SMP", "SMA"].map((o) => <option key={o} value={o}>{o === "Semua" ? "Semua jenjang" : o}</option>)}
          </select>
          <select className="select" value={mapel} onChange={(e) => setMapel(e.target.value)} aria-label="Mata pelajaran">
            {mapels.map((o) => <option key={o} value={o}>{o === "Semua" ? "Semua mapel" : o}</option>)}
          </select>
          <select className="select" value={aktual} onChange={(e) => setAktual(e.target.value)} aria-label="Nilai aktual">
            <option value="Semua">Semua nilai</option><option value="H">Tinggi</option><option value="M">Sedang</option><option value="L">Rendah</option>
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {th("id", "ID")}
                <th>Kelas</th>
                <th>Mapel</th>
                {th("risiko", "Skor risiko")}
                <th>Level</th>
                <th>Nilai aktual</th>
                <th>Prediksi</th>
                {th("engagement", "Keterlibatan")}
                <th>Absen</th>
                <th className="hide-md">Rekomendasi utama</th>
              </tr>
            </thead>
            <tbody>
              {view.map((s) => (
                <tr key={s.id} onClick={() => setSel(s)} className={sel?.id === s.id ? "sel" : ""} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setSel(s)}>
                  <td><b style={{ fontWeight: 500 }}>{s.id}</b></td>
                  <td>{s.jenjang} {s.kelas}{s.rombel}</td>
                  <td>{s.mapel}</td>
                  <td><div className="riskbar"><div className="progress"><span style={{ width: `${s.risiko}%` }} /></div><span className="num">{Math.round(s.risiko)}</span></div></td>
                  <td><LevelBadge level={s.level} /></td>
                  <td><ClassBadge c={s.aktual} /></td>
                  <td><ClassBadge c={s.prediksi} /></td>
                  <td className="num">{fmt(s.engagement)}</td>
                  <td>{s.absen_tinggi ? <span className="badge bad">&gt; 7 hari</span> : <span className="faint sm">≤ 7 hari</span>}</td>
                  <td className="hide-md muted sm" style={{ maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis" }}>{s.rekomendasi[0].aksi}</td>
                </tr>
              ))}
              {!view.length && <tr><td colSpan={10} className="muted" style={{ textAlign: "center", padding: 40 }}>Tidak ada siswa yang cocok dengan filter ini.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="pager">
          <span className="faint sm">Menampilkan {rows.length ? page * PAGE + 1 : 0}–{Math.min(rows.length, (page + 1) * PAGE)} dari {rows.length} siswa · prediksi tepat {fmt(acc)}%</span>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Sebelumnya</button>
            <span className="sm num">{page + 1} / {pages}</span>
            <button className="btn btn-ghost btn-sm" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Berikutnya</button>
          </div>
        </div>
      </Card>
      {sel && <StudentDetail s={sel} acuan={data.acuan_tinggi} onClose={() => { setSel(null); if (params.get("q")) setParams({}); }} />}
    </div>
  );
}
