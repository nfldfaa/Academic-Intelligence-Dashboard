import { Card, fmt, PageHead, useData } from "../lib";

export default function Metodologi() {
  const { data } = useData();
  const m = data.model;
  const best = m.evaluasi.find((e: { model: string }) => e.model === m.terbaik);
  const k = data.kpi;
  const QA = [
    ["Masalah apa yang ingin diselesaikan?", `Sekolah terlambat mengetahui siswa yang tertinggal. Di data ini ${fmt(k.persen_rendah)}% siswa bernilai Rendah (di bawah 70), dan tanda awalnya (absen berulang, jarang membuka materi LMS) sudah terlihat jauh sebelum nilai akhir keluar.`],
    ["Siapa pengguna utama dashboard?", "Wakasek kurikulum sebagai pengguna utama, lalu wali kelas dan guru BK yang menjalankan intervensi, serta guru mata pelajaran yang memantau keterlibatan kelasnya."],
    ["Data apa yang diperlukan?", "Aktivitas LMS per siswa (angkat tangan, akses materi, baca pengumuman, diskusi), jumlah absen, partisipasi dan kepuasan orang tua, data demografis dan akademik (jenjang, kelas, mapel, semester), serta label nilai sebagai target."],
    ["Informasi apa yang ditampilkan?", "Distribusi kinerja, KPI dengan target, pola per mapel dan jenjang, korelasi faktor, daftar siswa dengan skor risiko, faktor paling berpengaruh, segmen pola belajar, dan rekomendasi tindakan."],
    ["Bagaimana sistem melakukan analisis?", `Pipeline Python membersihkan data, menstandarkan fitur angka, dan mengubah kategori dengan one-hot encoding. Tiga model (regresi logistik, decision tree, random forest) dibandingkan dengan validasi silang 5 lipatan. ${m.terbaik} terpilih (akurasi ${fmt(best.cv_acc)}%, F1 makro ${fmt(best.cv_f1)}%). K-Means mengelompokkan siswa ke ${data.segmen.k} segmen berdasarkan 4 aktivitas LMS.`],
    ["Bagaimana sistem menghasilkan rekomendasi?", "Peluang nilai Rendah dan Sedang dari model diubah menjadi skor risiko 0–100. Untuk tiap siswa, aturan memilih tindakan berdasarkan faktor terlemah: absen > 7 hari, aktivitas LMS yang tertinggal jauh dari median siswa bernilai Tinggi, dan wali yang belum aktif. Pola data agregat menghasilkan rekomendasi tingkat sekolah."],
    ["Bagaimana dashboard membantu keputusan?", "Wakasek bisa menentukan program yang paling berdampak lewat simulasi (misalnya program kehadiran), wali kelas langsung mendapat daftar siswa prioritas beserta tindakan dan alasannya, dan semua angka bisa diunduh untuk rapat."],
  ];

  return (
    <div className="g">
      <PageHead eyebrow="Pendukung" title="Sumber data & metode" desc="Dokumentasi bagaimana sistem memperoleh data, mengolahnya, dan menghasilkan informasi cerdas." />
      <div className="g-12">
        <Card className="c6" title="Sumber dan asumsi data">
          <p className="muted" style={{ marginBottom: 12 }}>{data.meta.sumber}</p>
          <div className="metric-row"><span className="muted">Baris × kolom</span><b className="num">{data.meta.baris} × {data.meta.kolom}</b></div>
          <div className="metric-row"><span className="muted">Nilai kosong / duplikat persis</span><b className="num">{data.meta.nilai_kosong} / {data.meta.duplikat}</b></div>
          <div className="metric-row"><span className="muted">Label target</span><b>Rendah 0–69 · Sedang 70–89 · Tinggi 90–100</b></div>
          <div className="callout" style={{ marginTop: 14 }}>
            <span>
              <b style={{ fontWeight: 500 }}>Asumsi:</b> {data.meta.catatan} "Lulus KKM" diartikan sebagai nilai ≥ 70 (label Sedang atau Tinggi). ID siswa (SIS-001 dst.) dibuat oleh pipeline karena data asli anonim. Target KPI adalah asumsi kelompok.
              Duplikat persis ({data.meta.duplikat} baris) dipertahankan karena tanpa ID tidak bisa dipastikan sebagai siswa yang sama.
            </span>
          </div>
        </Card>
        <Card className="c6" title="Alur pengolahan">
          {[
            ["1. Ambil", "CSV ekspor LMS dibaca pipeline Python (pandas)."],
            ["2. Bersihkan", "Rapikan label negara, jenjang, mapel; ubah absen, survei, dan kepuasan menjadi 0/1; hitung skor keterlibatan (rata-rata 4 aktivitas)."],
            ["3. Siapkan fitur", "StandardScaler untuk angka, one-hot encoding untuk kategori (ColumnTransformer)."],
            ["4. Latih & uji", "Bagi 80/20 bertingkat + validasi silang 5 lipatan; bandingkan 3 model; ukur akurasi, F1 makro, dan recall kelas Rendah."],
            ["5. Skor semua siswa", "Peluang tiap siswa dihitung out-of-fold (cross_val_predict), sehingga tidak ada siswa yang dinilai oleh model yang pernah melihatnya."],
            ["6. Jelaskan", "Permutation importance untuk faktor berpengaruh; K-Means untuk segmen; median siswa Tinggi sebagai acuan."],
            ["7. Sajikan", "Hasil disimpan sebagai insights.json dan dibaca dashboard React di browser."],
          ].map(([t, d]) => (
            <div className="metric-row" key={t} style={{ gap: 16, justifyContent: "flex-start" }}>
              <b style={{ fontWeight: 500, minWidth: 116 }}>{t}</b><span className="muted">{d}</span>
            </div>
          ))}
        </Card>
      </div>
      <Card title="Algoritma yang dipakai">
        <div className="grid-3">
          <div>
            <h4 style={{ marginBottom: 6 }}>Regresi logistik multinomial</h4>
            <p className="muted sm">Memodelkan peluang tiap label nilai dengan fungsi softmax atas kombinasi linear fitur. Dipakai sebagai model utama dan simulator, karena koefisiennya bisa dijelaskan.</p>
          </div>
          <div>
            <h4 style={{ marginBottom: 6 }}>Decision tree & random forest</h4>
            <p className="muted sm">Pembanding non-linear. Random forest menggabungkan 400 pohon. Keduanya dinilai dengan protokol yang sama supaya adil.</p>
          </div>
          <div>
            <h4 style={{ marginBottom: 6 }}>K-Means</h4>
            <p className="muted sm">Mengelompokkan siswa berdasarkan kemiripan 4 aktivitas LMS yang sudah distandarkan. Jumlah klaster dinilai dengan silhouette score (k = 2 sampai 6).</p>
          </div>
        </div>
      </Card>
      <Card title="Jawaban 7 pertanyaan tugas">
        {QA.map(([q, a], i) => (
          <div className="qa" key={q}>
            <h4>{i + 1}. {q}</h4>
            <p className="muted">{a}</p>
          </div>
        ))}
      </Card>
    </div>
  );
}
