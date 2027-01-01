import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeftIcon, ArrowRightIcon, BrainIcon, ChalkboardTeacherIcon, DatabaseIcon, FunnelIcon, LightbulbIcon, MoonIcon, SunIcon,
  UserCircleIcon, UsersThreeIcon, XIcon,
} from "@phosphor-icons/react";
import { fmt, Loading, PillBars, TickGauge, useData, useTheme } from "../lib";
import { Brand } from "./Landing";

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
  const { theme, toggle } = useTheme();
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
  const top: { id: string; jenjang: string; kelas: string; mapel: string; risiko: number }[] = [...data.students].sort((a: { risiko: number }, b: { risiko: number }) => b.risiko - a.risiko).slice(0, 6);

  const slides = [
    <section key={0} className="slide slide-hero" aria-roledescription="slide" aria-label={`Slide 1 dari ${TOTAL}`}>
      <div className="hero-copy">
        <div>
          <span className="chip"><span className="dot" /> Tugas Proyek Sistem Informasi Cerdas</span>
          <h2 style={{ marginTop: 22 }}>Sinau: <span className="grad-text">Academic Intelligence</span> Dashboard</h2>
          <p className="lead muted" style={{ marginTop: 16 }}>Deteksi dini siswa berisiko dari jejak belajar di LMS, kehadiran, dan peran orang tua.</p>
        </div>
        <div className="hero-cta">
          <button className="btn btn-grad" onClick={() => go(1)}>Mulai presentasi <ArrowRightIcon size={16} /></button>
          <Link to="/dashboard" className="btn btn-ghost">Buka dashboard</Link>
        </div>
        <div className="hero-meta">
          <div><b className="num">{k.total_siswa}</b><span className="muted sm">siswa dianalisis</span></div>
          <div><b className="num">{fmt(best.cv_acc)}%</b><span className="muted sm">akurasi {m.terbaik.toLowerCase()}</span></div>
          <div><b className="num">6</b><span className="muted sm">komponen dashboard</span></div>
        </div>
      </div>
      <div className="phone">
        <div className="phone-top">
          <div><b>Perlu perhatian</b><div className="sm" style={{ opacity: 0.9 }}>Skor risiko tertinggi</div></div>
          <span className="faint sm num" style={{ color: "#fff" }}>1 / {TOTAL}</span>
        </div>
        <div style={{ textAlign: "center", padding: "18px 0 6px" }}>
          <div style={{ fontSize: 56, fontWeight: 500, letterSpacing: "-.04em" }} className="num">{k.risiko_tinggi}<span style={{ fontSize: 18, color: "#a9a5b3", marginLeft: 8 }}>dari {k.total_siswa}</span></div>
          <div className="sm" style={{ color: "#a9a5b3" }}>siswa berisiko tinggi</div>
        </div>
        <div className="phone-list">
          {top.map((st) => (
            <div className="p-item" key={st.id}>
              <div><b>{st.id}</b> <span className="muted sm">· {st.jenjang} kelas {st.kelas} · {st.mapel}</span></div>
              <div className="p-risk num">{Math.round(st.risiko)}</div>
            </div>
          ))}
        </div>
      </div>
    </section>,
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
        {([["Wakasek kurikulum", "Pengguna utama: KPI, program sekolah", UserCircleIcon], ["Wali kelas & guru BK", "Daftar siswa prioritas dan tindakannya", UsersThreeIcon], ["Guru mata pelajaran", "Pola keterlibatan kelas, simulator", ChalkboardTeacherIcon]] as const).map(([a, b, Ic]) => (
          <div className="card feat" key={a}><span className="ic"><Ic size={22} /></span><h3>{a}</h3><p className="muted">{b}</p></div>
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
        {([["01", "Ambil", "CSV xAPI-Edu-Data dari Kaggle", DatabaseIcon], ["02", "Olah", "Bersihkan, standarkan, one-hot", FunnelIcon], ["03", "Analisis", "3 model + K-Means", BrainIcon], ["04", "Rekomendasi", "Skor risiko + aturan faktor terlemah", LightbulbIcon]] as const).map(([n, a, b, Ic]) => (
          <div className="card feat" key={a}><span className="faint sm num">{n}</span><span className="ic"><Ic size={22} /></span><h3>{a}</h3><p className="muted">{b}</p></div>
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
        {data.rekomendasi.slice(0, 2).map((r: { id: string; judul: string; dampak: string; skor: number }) => (
          <div className="card" key={r.id}><span className="faint sm">Skor prioritas {fmt(r.skor, 0)}</span><h3 style={{ fontSize: 19, marginTop: 6 }}>{r.judul}</h3><p className="muted sm" style={{ marginTop: 8 }}>{r.dampak}</p></div>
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
    <div className="site deck" data-theme={theme}>
      <header className="deck-bar">
        <Brand />
        <div className="deck-dots" aria-hidden>{slides.map((_, j) => <span key={j} className={j === i ? "on" : ""} />)}</div>
        <div className="deck-actions">
          <button className="icon-btn" onClick={toggle} aria-label={theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"}>{theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}</button>
          <button className="icon-btn" onClick={() => go(-1)} disabled={i === 0} aria-label="Slide sebelumnya"><ArrowLeftIcon size={16} /></button>
          <button className="icon-btn" onClick={() => go(1)} disabled={i === TOTAL - 1} aria-label="Slide berikutnya"><ArrowRightIcon size={16} /></button>
          <Link to="/dashboard" className="btn btn-dark btn-sm hide-sm">Dashboard <ArrowRightIcon size={14} /></Link>
          <Link to="/" className="icon-btn" aria-label="Tutup presentasi"><XIcon size={16} /></Link>
        </div>
      </header>
      <div className="deck-stage">{slides[i]}</div>
      <p className="faint xs" style={{ textAlign: "center" }}>Slide {i + 1} dari {TOTAL} · gunakan tombol panah di keyboard untuk berpindah slide.</p>
    </div>
  );
}
