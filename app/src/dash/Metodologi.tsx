import { ArrowSquareOutIcon, BookOpenIcon, BrainIcon, DatabaseIcon, FlowArrowIcon, QuestionIcon } from "@phosphor-icons/react";
import { useData } from "../lib";
import { num as fmt, PageHead, Panel } from "./ui";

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

  const FLOW = [
    ["Ambil", "CSV ekspor LMS dibaca pipeline Python (pandas)."],
    ["Bersihkan", "Rapikan label negara, jenjang, mapel; ubah absen, survei, dan kepuasan menjadi 0/1; hitung skor keterlibatan (rata-rata 4 aktivitas)."],
    ["Siapkan fitur", "StandardScaler untuk angka, one-hot encoding untuk kategori (ColumnTransformer)."],
    ["Latih dan uji", "Bagi 80/20 bertingkat dan validasi silang 5 lipatan; bandingkan 3 model; ukur akurasi, F1 makro, dan recall kelas Rendah."],
    ["Skor semua siswa", "Peluang tiap siswa dihitung out-of-fold (cross_val_predict), jadi tidak ada siswa yang dinilai model yang pernah melihatnya."],
    ["Jelaskan", "Permutation importance untuk faktor berpengaruh, K-Means untuk segmen, median siswa Tinggi sebagai acuan."],
    ["Rekomendasikan", "8 rekomendasi sekolah diberi skor prioritas; tiap siswa mendapat tindakan dari faktor terlemahnya."],
    ["Sajikan", "Hasil disimpan sebagai insights.json dan dibaca dashboard React di browser."],
  ];
  return (
    <>
      <PageHead icon={<BookOpenIcon size={14} weight="fill" />} kicker="Pendukung" judul="Sumber dan metode" desc="Bagaimana sistem memperoleh data, mengolahnya, dan menghasilkan informasi cerdas." />
      <div className="grid g2">
        <Panel title="Sumber dan asumsi data" icon={<DatabaseIcon size={18} />}
          note={`${data.meta.catatan} "Lulus KKM" diartikan sebagai nilai 70 ke atas (label Sedang atau Tinggi). ID siswa (SIS-001 dst.) dibuat pipeline karena data asli anonim. Target KPI adalah asumsi kelompok. ${data.meta.duplikat} baris duplikat persis dipertahankan karena tanpa ID tidak bisa dipastikan sebagai siswa yang sama.`}>
          <p className="muted" style={{ margin: "0 0 14px", fontSize: 14 }}>{data.meta.sumber}</p>
          <dl className="kv">
            <div><dt>Baris × kolom</dt><dd>{data.meta.baris} × {data.meta.kolom}</dd></div>
            <div><dt>Nilai kosong</dt><dd>{data.meta.nilai_kosong}</dd></div>
            <div><dt>Duplikat persis</dt><dd>{data.meta.duplikat}</dd></div>
            <div><dt>Label target</dt><dd>Rendah 0–69 · Sedang 70–89 · Tinggi 90–100</dd></div>
            <div><dt>Dataset</dt><dd><a className="link" href="https://www.kaggle.com/datasets/aljarah/xAPI-Edu-Data" target="_blank" rel="noreferrer">Kaggle xAPI-Edu-Data <ArrowSquareOutIcon size={13} /></a></dd></div>
          </dl>
        </Panel>
        <Panel title="Alur pengolahan" icon={<FlowArrowIcon size={18} />}>
          <div className="list">
            {FLOW.map(([t, d], i) => (
              <div className="list-item" key={t} style={{ gridTemplateColumns: "34px 1fr" }}>
                <span className="mono" style={{ color: "var(--accent)" }}>{String(i + 1).padStart(2, "0")}</span>
                <span><div className="t">{t}</div><div className="s" style={{ WebkitLineClamp: "unset" as never }}>{d}</div></span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <Panel title="Algoritma yang dipakai" icon={<BrainIcon size={18} />}>
        <div className="grid g3">
          {[
            ["Regresi logistik multinomial", "Memodelkan peluang tiap label nilai dengan fungsi softmax atas kombinasi linear fitur. Dipakai sebagai model utama dan simulator, karena koefisiennya bisa dijelaskan."],
            ["Decision tree dan random forest", "Pembanding non-linear. Random forest menggabungkan 400 pohon. Keduanya dinilai dengan protokol yang sama supaya adil."],
            ["K-Means", "Mengelompokkan siswa berdasarkan kemiripan 4 aktivitas LMS yang sudah distandarkan. Jumlah klaster dinilai dengan silhouette score (k = 2 sampai 6)."],
          ].map(([t, d]) => (
            <div key={t} className="dsec">
              <div className="dsec-h">{t}</div>
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>{d}</p>
            </div>
          ))}
        </div>
      </Panel>
      <Panel title="Jawaban 7 pertanyaan tugas" icon={<QuestionIcon size={18} />}>
        <div className="grid g2">
          {QA.map(([q, a], i) => (
            <div className="dsec" key={q}>
              <div className="dsec-h"><span>{String(i + 1).padStart(2, "0")}</span>{q}</div>
              <p className="muted" style={{ margin: 0, fontSize: 14 }}>{a}</p>
            </div>
          ))}
        </div>
      </Panel>
    </>
  );
}
