import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRightIcon, BellIcon, BrainIcon, ChalkboardTeacherIcon, ChartBarIcon, DatabaseIcon, GaugeIcon, LightbulbIcon,
  PulseIcon, SquaresFourIcon, StudentIcon, TreeStructureIcon, UserCircleGearIcon, WarningCircleIcon,
} from "@phosphor-icons/react";
import { fmt, PillBars, TickGauge, useData, type Student } from "../lib";

export function Brand({ to = "/", sub = true }: { to?: string; sub?: boolean }) {
  return (
    <Link to={to} className="brand" aria-label="Sinau, beranda">
      <span className="brand-mark">
        <StudentIcon size={20} weight="fill" />
      </span>
      <span className="brand-txt">
        Sinau
        {sub && <small>Academic Intelligence</small>}
      </span>
    </Link>
  );
}

function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setIn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIn(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setIn(true), io.disconnect()), { threshold: 0, rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    // cadangan: konten tetap tampil walau pengamat tidak terpicu (cetak, tangkapan layar penuh)
    const t = window.setTimeout(() => setIn(true), 2500);
    return () => {
      io.disconnect();
      window.clearTimeout(t);
    };
  }, []);
  return (
    <div ref={ref} className={`reveal ${inView ? "in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

const FEATURES = [
  { ic: SquaresFourIcon, t: "Dashboard Overview", d: "Satu layar ringkasan: distribusi kinerja, siswa berisiko, dan keterlibatan per jenjang.", to: "/dashboard" },
  { ic: GaugeIcon, t: "KPI Monitoring", d: "Enam indikator kunci dengan target sekolah: kelulusan KKM, kehadiran, keterlibatan, peran wali.", to: "/dashboard/kpi" },
  { ic: ChartBarIcon, t: "Data Visualization", d: "Grafik per mapel, jenjang, perilaku belajar, dan korelasi faktor dengan nilai.", to: "/dashboard/visualisasi" },
  { ic: PulseIcon, t: "Data Monitoring", d: "Tabel 480 siswa dengan filter, skor risiko, dan profil lengkap tiap siswa.", to: "/dashboard/monitoring" },
  { ic: BrainIcon, t: "Intelligent Analysis", d: "Perbandingan tiga model klasifikasi, faktor paling berpengaruh, segmentasi K-Means, dan simulator.", to: "/dashboard/analisis" },
  { ic: LightbulbIcon, t: "Decision Support", d: "Rekomendasi tingkat sekolah dan daftar intervensi per siswa yang bisa diunduh.", to: "/dashboard/rekomendasi" },
];

export default function Landing() {
  const { data } = useData();
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  const k = data?.kpi;
  const top: Student[] = data ? [...data.students].sort((a: Student, b: Student) => b.risiko - a.risiko).slice(0, 5) : [];
  const hist: number[] = data ? data.hist_engagement.map((h: Record<string, number>) => h.Rendah + h.Sedang + h.Tinggi) : [3, 5, 7, 6, 8, 9, 7, 6, 4, 2];
  const best = data?.model.evaluasi.find((e: { model: string }) => e.model === data.model.terbaik);

  return (
    <div className="site landing">
      <a href="#isi" className="sr-only">Lewati ke konten</a>
      <header className={`nav ${scrolled ? "scrolled" : ""}`}>
        <div className="wrap nav-in">
          <Brand />
          <nav className="nav-links" aria-label="Navigasi halaman">
            <a href="#masalah">Masalah</a>
            <a href="#pengguna">Pengguna</a>
            <a href="#fitur">Fitur</a>
            <a href="#cara-kerja">Cara kerja</a>
            <a href="#data">Data & model</a>
            <Link to="/presentasi">Presentasi</Link>
          </nav>
          <Link to="/masuk" className="btn btn-dark btn-sm">
            Masuk dashboard <ArrowRightIcon size={16} />
          </Link>
        </div>
      </header>

      <main id="isi">
        {/* ---------------- HERO ---------------- */}
        <section className="hero">
          <div className="wrap g">
            <div className="hero-grid">
              <Reveal className="hero-copy">
                <div>
                  <span className="chip"><span className="dot" /> Academic Intelligence Dashboard</span>
                  <h1 style={{ marginTop: 22 }}>
                    Kenali siswa yang <span className="grad-text">mulai tertinggal</span>, sebelum nilainya jatuh.
                  </h1>
                  <p className="lead">
                    Sinau membaca jejak belajar siswa di LMS, kehadiran, dan keterlibatan orang tua, lalu memberi skor risiko dan saran tindakan untuk guru.
                  </p>
                </div>
                <div className="hero-cta">
                  <Link to="/masuk" className="btn btn-grad">Coba dashboard <ArrowRightIcon size={16} /></Link>
                  <Link to="/presentasi" className="btn btn-ghost">Lihat presentasi</Link>
                </div>
                <div className="hero-meta">
                  <div><b className="num">{k ? k.total_siswa : "480"}</b><span className="muted sm">siswa dianalisis</span></div>
                  <div><b className="num">{best ? `${fmt(best.cv_acc)}%` : "–"}</b><span className="muted sm">akurasi model (validasi silang)</span></div>
                  <div><b className="num">6</b><span className="muted sm">komponen dashboard</span></div>
                </div>
              </Reveal>

              <Reveal delay={120} className="phone" >
                <div className="phone-top">
                  <div>
                    <b>Perlu perhatian</b>
                    <div className="sm" style={{ opacity: 0.9 }}>Diurutkan dari skor risiko tertinggi</div>
                  </div>
                  <span style={{ width: 40, height: 40, borderRadius: "50%", background: "rgba(255,255,255,.25)", display: "grid", placeItems: "center" }}>
                    <BellIcon size={18} />
                  </span>
                </div>
                <div style={{ textAlign: "center", padding: "18px 0 6px" }}>
                  <span className="chip" style={{ background: "#1f1e24", borderColor: "#2f2e36", color: "#d9d6e0" }}>Siswa risiko tinggi</span>
                  <div style={{ fontSize: 52, fontWeight: 500, letterSpacing: "-.04em", marginTop: 6 }} className="num">
                    {k ? k.risiko_tinggi : "–"}<span style={{ fontSize: 18, color: "#a9a5b3" }}> dari {k?.total_siswa ?? "–"}</span>
                  </div>
                </div>
                <div className="phone-list">
                  {top.map((s) => (
                    <div className="p-item" key={s.id}>
                      <div>
                        <b>{s.id}</b> <span className="muted sm">· {s.jenjang} kelas {s.kelas} · {s.mapel}</span>
                        <div className="muted xs" style={{ marginTop: 2 }}>{s.rekomendasi[0]?.aksi}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div className="p-risk num">{Math.round(s.risiko)}</div>
                        <div className="muted xs">skor</div>
                      </div>
                    </div>
                  ))}
                  {!data && <div className="muted sm" style={{ padding: 20 }}>Memuat data…</div>}
                </div>
                <Link to="/masuk" className="phone-foot">
                  <span>Lihat {k ? k.risiko_tinggi : "semua"} siswa dan tindakannya di dashboard</span>
                  <ArrowRightIcon size={16} />
                </Link>
              </Reveal>
            </div>

            <div className="bento" style={{ gridTemplateColumns: "1fr 1.6fr 1fr" }}>
              <Reveal className="card" delay={60}>
                <p className="muted" style={{ textAlign: "center" }}>Keterlibatan LMS</p>
                <div className="stat-big num" style={{ textAlign: "center", margin: "10px 0 4px" }}>
                  {k ? fmt(k.rata_engagement) : "–"}<small>/100</small>
                </div>
                <p className="faint sm" style={{ textAlign: "center", marginBottom: 18 }}>Rata-rata 4 aktivitas belajar</p>
                <PillBars values={hist} highlight={[6, 7, 8]} height={110} />
              </Reveal>
              <Reveal className="card grad" delay={120}>
                <div className="ws-title">Ruang Kerja Akademik</div>
                <p style={{ textAlign: "center", opacity: 0.9, marginTop: 6 }}>Semua kelas · Semester Ganjil & Genap</p>
                <div className="ws-big num">{k ? `${fmt(k.estimasi_lulus_kkm)}%` : "–"}</div>
                <p style={{ textAlign: "center", marginTop: -8, marginBottom: 18, opacity: 0.92 }}>siswa mencapai nilai ≥ 70 (lulus KKM)</p>
                <div className="chips-row">
                  <span className="chip glass">Absen &gt; 7 hari</span>
                  <span className="chip glass">Akses materi</span>
                  <span className="chip glass">Peran wali</span>
                  <span className="chip glass">+3 faktor</span>
                </div>
              </Reveal>
              <Reveal className="card" delay={180}>
                <p className="muted" style={{ textAlign: "center" }}>Distribusi kinerja</p>
                <div style={{ marginTop: 14 }}>
                  <TickGauge value={k ? k.persen_tinggi + k.persen_sedang : 0} label={<span className="num">{k ? `${fmt(k.persen_tinggi)}%` : "–"}</span>} sub="nilai Tinggi (90–100)" size={230} />
                </div>
                <div className="legend" style={{ justifyContent: "center", marginTop: 14 }}>
                  <span className="cls cls-H">{k ? `${fmt(k.persen_tinggi)}%` : ""}</span>
                  <span className="cls cls-M">{k ? `${fmt(k.persen_sedang)}%` : ""}</span>
                  <span className="cls cls-L">{k ? `${fmt(k.persen_rendah)}%` : ""}</span>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------------- MASALAH ---------------- */}
        <section className="section" id="masalah">
          <div className="wrap grid-2">
            <Reveal className="card" >
              <span className="eyebrow">Masalah yang diselesaikan</span>
              <h2 style={{ fontSize: "clamp(26px,3vw,38px)", letterSpacing: "-.03em" }}>Sekolah baru tahu siswa tertinggal saat rapor dibagikan.</h2>
              <div className="problem-list">
                <div><WarningCircleIcon size={20} weight="fill" /><span>Data aktivitas LMS, absensi, dan survei orang tua tersebar dan jarang dibaca bersama.</span></div>
                <div><WarningCircleIcon size={20} weight="fill" /><span>Wali kelas menangani puluhan siswa, sehingga tanda awal seperti absen berulang mudah terlewat.</span></div>
                <div><WarningCircleIcon size={20} weight="fill" /><span>Intervensi biasanya seragam, tidak disesuaikan dengan penyebab tiap siswa.</span></div>
              </div>
            </Reveal>
            <Reveal className="card grad" delay={100}>
              <span className="eyebrow" style={{ color: "rgba(255,255,255,.85)" }}>Tujuan aplikasi</span>
              <h2 style={{ fontSize: "clamp(26px,3vw,38px)", letterSpacing: "-.03em" }}>Deteksi dini, penyebab yang jelas, tindakan yang tepat.</h2>
              <div className="problem-list">
                {["Memantau kinerja, kehadiran, dan keterlibatan siswa dalam satu dashboard.", "Memprediksi siswa yang berisiko mendapat nilai di bawah KKM.", "Memberi rekomendasi intervensi per siswa dan per sekolah, lengkap dengan alasannya."].map((t) => (
                  <div key={t}><ArrowRightIcon size={18} style={{ color: "#fff" }} /><span>{t}</span></div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------------- PENGGUNA ---------------- */}
        <section className="section" id="pengguna" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-h">
              <h2>Dibuat untuk orang yang mengambil keputusan di sekolah.</h2>
              <p>Tiap pengguna melihat data yang sama, tetapi memakai bagian dashboard yang berbeda.</p>
            </div>
            <div className="grid-3">
              {[
                { ic: UserCircleGearIcon, n: "Wakasek Kurikulum", d: "Pengguna utama. Memantau KPI sekolah, membandingkan jenjang dan mapel, lalu menetapkan program.", u: "Overview, KPI, Rekomendasi" },
                { ic: ChalkboardTeacherIcon, n: "Wali kelas & guru BK", d: "Membuka daftar siswa berisiko, membaca penyebabnya, dan menjalankan intervensi personal.", u: "Monitoring, Rekomendasi" },
                { ic: StudentIcon, n: "Guru mata pelajaran", d: "Melihat pola keterlibatan kelasnya di LMS dan menguji skenario lewat simulator.", u: "Visualisasi, Analisis" },
              ].map((p, i) => (
                <Reveal className="card persona" key={p.n} delay={i * 80}>
                  <span className="avatar"><p.ic size={22} /></span>
                  <div>
                    <h3 style={{ fontSize: 19 }}>{p.n}</h3>
                    <p className="muted" style={{ margin: "6px 0 10px" }}>{p.d}</p>
                    <span className="faint sm">Memakai: {p.u}</span>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- FITUR ---------------- */}
        <section className="section" id="fitur" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-h">
              <h2>Enam komponen, dari angka mentah sampai keputusan.</h2>
              <p>Setiap komponen wajib tugas menjadi satu menu di dashboard.</p>
            </div>
            <div className="grid-3">
              {FEATURES.map((f, i) => (
                <Reveal key={f.t} delay={(i % 3) * 80}>
                  <Link to={f.to} className="card feat" style={{ textDecoration: "none", height: "100%" }}>
                    <span className="ic"><f.ic size={22} /></span>
                    <h3>{f.t}</h3>
                    <p className="muted">{f.d}</p>
                    <span className="tag">Komponen {i + 1} dari 6 →</span>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- CARA KERJA ---------------- */}
        <section className="section" id="cara-kerja" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <div className="section-h">
              <h2>Bagaimana data berubah menjadi informasi cerdas.</h2>
              <p>Pipeline Python dijalankan sekali, hasilnya dibaca dashboard sebagai file JSON statis.</p>
            </div>
            <div className="grid-4">
              {[
                { ic: DatabaseIcon, t: "Memperoleh data", d: "Log aktivitas LMS (angkat tangan, akses materi, pengumuman, diskusi), absensi, survei wali, dan label nilai." },
                { ic: TreeStructureIcon, t: "Mengolah data", d: "Membersihkan label, menstandarkan angka, one-hot encoding kategori, dan membuat skor keterlibatan." },
                { ic: BrainIcon, t: "Menganalisis", d: "Tiga model klasifikasi dibandingkan; terbaik dipakai untuk peluang nilai Rendah. K-Means mengelompokkan perilaku belajar." },
                { ic: LightbulbIcon, t: "Merekomendasikan", d: "Skor risiko digabung dengan faktor terlemah tiap siswa untuk memilih intervensi yang paling relevan." },
              ].map((s, i) => (
                <Reveal className="card step" key={s.t} delay={i * 80}>
                  <span className="n">0{i + 1}</span>
                  <div className="feat" style={{ minHeight: 0, gap: 0, marginTop: 14 }}>
                    <span className="ic"><s.ic size={22} /></span>
                  </div>
                  <h3>{s.t}</h3>
                  <p className="muted">{s.d}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- DATA & MODEL ---------------- */}
        <section className="section" id="data" style={{ paddingTop: 0 }}>
          <div className="wrap grid-2">
            <Reveal className="card">
              <span className="eyebrow">Dataset</span>
              <h3 style={{ fontSize: 24 }}>Students' Academic Performance (xAPI-Edu-Data)</h3>
              <p className="muted" style={{ margin: "8px 0 14px" }}>
                Data publik dari LMS Kalboard 360, dikumpulkan Amrieh, Hamtini & Aljarah (2016) dan tersedia di Kaggle. Data tingkat sekolah SD–SMA, bukan simulasi.
              </p>
              <div className="metric-row"><span className="muted">Baris siswa</span><b className="num">{data?.meta.baris ?? 480}</b></div>
              <div className="metric-row"><span className="muted">Kolom asli</span><b className="num">{data?.meta.kolom ?? 17}</b></div>
              <div className="metric-row"><span className="muted">Nilai kosong</span><b className="num">{data?.meta.nilai_kosong ?? 0}</b></div>
              <div className="metric-row"><span className="muted">Label kinerja</span><b>Rendah 0–69 · Sedang 70–89 · Tinggi 90–100</b></div>
            </Reveal>
            <Reveal className="card" delay={100}>
              <span className="eyebrow">Model terpilih</span>
              <h3 style={{ fontSize: 24 }}>{data?.model.terbaik ?? "–"}</h3>
              <p className="muted" style={{ margin: "8px 0 14px" }}>Dipilih dari tiga model berdasarkan F1 makro pada validasi silang 5 lipatan.</p>
              {best && (
                <>
                  <div className="metric-row"><span className="muted">Akurasi validasi silang</span><b className="num">{fmt(best.cv_acc)}% ± {fmt(best.cv_acc_sd)}</b></div>
                  <div className="metric-row"><span className="muted">F1 makro</span><b className="num">{fmt(best.cv_f1)}%</b></div>
                  <div className="metric-row"><span className="muted">Recall siswa nilai Rendah (data uji)</span><b className="num">{fmt(data.model.recall_L)}%</b></div>
                  <div className="metric-row"><span className="muted">Acuan tanpa model (tebak kelas terbanyak)</span><b className="num">{fmt(data.model.baseline)}%</b></div>
                </>
              )}
            </Reveal>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap">
            <Reveal className="card grad cta-card">
              <h2>Siap melihat siapa yang perlu dibantu minggu ini?</h2>
              <p style={{ opacity: 0.9, margin: "12px auto 26px", maxWidth: 520 }}>Masuk dengan akun demo untuk menjelajahi keenam komponen dashboard.</p>
              <Link to="/masuk" className="btn" style={{ background: "#fff", color: "#1b1a1f" }}>
                Masuk dashboard <ArrowRightIcon size={16} />
              </Link>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="wrap footer">
        <span>Sinau · Tugas Proyek Sistem Informasi Cerdas, Universitas Dian Nuswantoro</span>
        <span>Data: xAPI-Edu-Data (Kaggle). Nama aplikasi dan desain bersifat fiktif untuk keperluan tugas.</span>
      </footer>
    </div>
  );
}
