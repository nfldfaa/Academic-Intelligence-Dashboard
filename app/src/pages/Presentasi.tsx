import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftIcon, ArrowRightIcon, XIcon } from "@phosphor-icons/react";
import { fmt, Loading, PillBars, TickGauge, useData } from "../lib";

type Eval = { model: string; cv_acc: number; cv_acc_sd: number; cv_f1: number };

function Slide({ n, total, eyebrow, title, children, grad = false }: { n: number; total: number; eyebrow: string; title: ReactNode; children?: ReactNode; grad?: boolean }) {
  return (
    <section className={`slide ${grad ? "grad" : ""}`} aria-roledescription="slide" aria-label={`Slide ${n} dari ${total}`}>
      <div className="slide-top">
        <span className="eyebrow">{eyebrow}</span>
        <span className="faint sm num">{n} / {total}</span>
      </div>
      <h2>{title}</h2>
      <div className="slide-body">{children}</div>
    </section>
  );
}

export default function Presentasi() {
  const { data } = useData();
  const [i, setI] = useState(0);
  const TOTAL = 9;
  const go = useCallback((d: number) => setI((x) => Math.max(0, Math.min(TOTAL - 1, x + d))), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (["ArrowRight", "PageDown", " "].includes(e.key)) go(1);
      if (["ArrowLeft", "PageUp"].includes(e.key)) go(-1);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go]);
  if (!data) return <div className="site"><Loading /></div>;
  const k = data.kpi;
  const m = data.model;
  const best: Eval = m.evaluasi.find((e: Eval) => e.model === m.terbaik);

  const slides = [
    <Slide key={0} n={1} total={TOTAL} eyebrow="Tugas Proyek Sistem Informasi Cerdas" title={<>Sinau: <span className="grad-text">Academic Intelligence</span> Dashboard</>}>
      <p className="lead muted">Deteksi dini siswa berisiko dari jejak belajar di LMS, kehadiran, dan peran orang tua.</p>
      <div className="chips-row" style={{ justifyContent: "flex-start", marginTop: 24 }}>
        <span className="chip"><span className="dot" /> {k.total_siswa} siswa</span>
        <span className="chip"><span className="dot" /> 6 komponen dashboard</span>
        <span className="chip"><span className="dot" /> {m.terbaik}, akurasi {fmt(best.cv_acc)}%</span>
      </div>
    </Slide>,
    <Slide key={1} n={2} total={TOTAL} eyebrow="Masalah" title="Sekolah baru tahu siswa tertinggal saat rapor dibagikan.">
      <div className="slide-grid">
        <div className="card"><div className="stat-big num">{fmt(k.persen_rendah)}%</div><p className="muted">siswa bernilai Rendah (di bawah 70)</p></div>
        <div className="card"><div className="stat-big num">{fmt(k.persen_absen_tinggi)}%</div><p className="muted">siswa absen lebih dari 7 hari</p></div>
        <div className="card"><div className="stat-big num">{fmt(100 - k.partisipasi_wali)}%</div><p className="muted">wali tidak mengisi survei sekolah</p></div>
      </div>
      <p className="muted" style={{ marginTop: 18 }}>Tujuan: memantau, memprediksi siswa berisiko, dan memberi tindakan yang tepat untuk tiap siswa.</p>
    </Slide>,
    <Slide key={2} n={3} total={TOTAL} eyebrow="Pengguna" title="Tiga pengguna, satu sumber data.">
      <div className="slide-grid">
        {[["Wakasek kurikulum", "Pengguna utama: KPI, program sekolah"], ["Wali kelas & guru BK", "Daftar siswa prioritas dan tindakannya"], ["Guru mata pelajaran", "Pola keterlibatan kelas, simulator"]].map(([a, b]) => (
          <div className="card" key={a}><h3 style={{ fontSize: 22 }}>{a}</h3><p className="muted" style={{ marginTop: 8 }}>{b}</p></div>
        ))}
      </div>
    </Slide>,
    <Slide key={3} n={4} total={TOTAL} eyebrow="Data" title="Dataset publik xAPI-Edu-Data (LMS Kalboard 360).">
      <div className="slide-grid">
        <div className="card"><div className="stat-big num">{data.meta.baris}</div><p className="muted">siswa, {data.meta.kolom} kolom, {data.meta.nilai_kosong} nilai kosong</p></div>
        <div className="card"><h3 style={{ fontSize: 20 }}>Fitur</h3><p className="muted" style={{ marginTop: 8 }}>4 aktivitas LMS, absen, survei & kepuasan wali, jenjang, kelas, mapel, semester</p></div>
        <div className="card"><h3 style={{ fontSize: 20 }}>Target</h3><p className="muted" style={{ marginTop: 8 }}>Rendah 0–69 · Sedang 70–89 · Tinggi 90–100</p></div>
      </div>
    </Slide>,
    <Slide key={4} n={5} total={TOTAL} eyebrow="Cara kerja" title="Dari CSV menjadi rekomendasi.">
      <div className="slide-grid four">
        {[["01 Ambil", "CSV ekspor LMS"], ["02 Olah", "Bersihkan, standarkan, one-hot"], ["03 Analisis", "3 model + K-Means"], ["04 Rekomendasi", "Skor risiko + aturan faktor terlemah"]].map(([a, b]) => (
          <div className="card" key={a}><h3 style={{ fontSize: 20 }}>{a}</h3><p className="muted" style={{ marginTop: 8 }}>{b}</p></div>
        ))}
      </div>
    </Slide>,
    <Slide key={5} n={6} total={TOTAL} eyebrow="Analisis cerdas" title={`${m.terbaik} dipilih dari tiga model.`}>
      <div className="slide-grid">
        {m.evaluasi.map((e: Eval) => (
          <div className={`card ${e.model === m.terbaik ? "grad" : ""}`} key={e.model}>
            <h3 style={{ fontSize: 20 }}>{e.model}</h3>
            <div className="stat-big num" style={{ marginTop: 10 }}>{fmt(e.cv_acc)}%</div>
            <p className={e.model === m.terbaik ? "" : "muted"}>akurasi CV · F1 {fmt(e.cv_f1)}%</p>
          </div>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 18 }}>Acuan tanpa model {fmt(m.baseline)}%. Recall siswa bernilai Rendah {fmt(m.recall_L)}%. Faktor terkuat: {m.importance.slice(0, 3).map((f: { fitur: string }) => f.fitur.toLowerCase()).join(", ")}.</p>
    </Slide>,
    <Slide key={6} n={7} total={TOTAL} eyebrow="Dashboard" title="Enam komponen wajib dalam satu aplikasi.">
      <div className="slide-grid">
        <div className="card"><TickGauge value={k.estimasi_lulus_kkm} label={<span className="num">{fmt(k.estimasi_lulus_kkm)}%</span>} sub="lulus KKM" size={220} /></div>
        <div className="card"><p className="muted">Keterlibatan LMS</p><div className="stat-big num" style={{ margin: "8px 0 14px" }}>{fmt(k.rata_engagement)}</div><PillBars values={data.hist_engagement.map((h: Record<string, number>) => h.Rendah + h.Sedang + h.Tinggi)} highlight={[6, 7, 8]} height={90} /></div>
        <div className="card"><p className="muted sm">Overview · KPI Monitoring · Data Visualization · Data Monitoring · Intelligent Analysis · Decision Support</p></div>
      </div>
    </Slide>,
    <Slide key={7} n={8} total={TOTAL} eyebrow="Rekomendasi" title="Program kehadiran memberi dampak terbesar.">
      <div className="slide-grid">
        <div className="card grad"><div className="stat-big num">{k.risiko_tinggi}</div><p>siswa berisiko tinggi saat ini</p></div>
        {data.rekomendasi_sekolah.slice(0, 2).map((r: { judul: string; dasar: string }) => (
          <div className="card" key={r.judul}><h3 style={{ fontSize: 19 }}>{r.judul}</h3><p className="muted sm" style={{ marginTop: 8 }}>{r.dasar}</p></div>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 18 }}>Tiap siswa berisiko mendapat 1–3 tindakan sesuai faktor terlemahnya, dan daftarnya bisa diunduh.</p>
    </Slide>,
    <Slide key={8} n={9} total={TOTAL} eyebrow="Penutup" title="Membantu guru bertindak sebelum nilai jatuh." grad>
      <p style={{ opacity: 0.92, maxWidth: 620 }}>Keterbatasan: data satu tahun ajaran tanpa IPK dan deret waktu; skor risiko perlu dikonfirmasi guru. Pengembangan: hubungkan ke data sekolah asli dan perbarui otomatis tiap minggu.</p>
      <Link to="/masuk" className="btn" style={{ background: "#fff", color: "#1b1a1f", marginTop: 26 }}>Buka dashboard <ArrowRightIcon size={16} /></Link>
    </Slide>,
  ];

  return (
    <div className="site deck">
      <div className="deck-bar">
        <Link to="/" className="icon-btn" aria-label="Tutup presentasi"><XIcon size={16} /></Link>
        <div className="deck-dots" aria-hidden>{slides.map((_, j) => <span key={j} className={j === i ? "on" : ""} />)}</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="icon-btn" onClick={() => go(-1)} disabled={i === 0} aria-label="Slide sebelumnya"><ArrowLeftIcon size={16} /></button>
          <button className="icon-btn" onClick={() => go(1)} disabled={i === TOTAL - 1} aria-label="Slide berikutnya"><ArrowRightIcon size={16} /></button>
        </div>
      </div>
      <div className="deck-stage">{slides[i]}</div>
      <p className="faint xs" style={{ textAlign: "center" }}>Gunakan tombol panah di keyboard untuk berpindah slide.</p>
    </div>
  );
}
