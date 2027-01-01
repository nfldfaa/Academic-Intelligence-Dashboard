/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRightIcon, ArrowSquareOutIcon, CaretDownIcon, DatabaseIcon, PresentationChartIcon } from "@phosphor-icons/react";
import { useData } from "../lib";
import { DataTable } from "./table";
import { num as fmt } from "./ui";

const KAGGLE = "https://www.kaggle.com/datasets/aljarah/xAPI-Edu-Data";

const STEPS: [string, string][] = [
  ["Ambil data", "CSV xAPI-Edu-Data dari Kaggle dibaca dengan pandas."],
  ["Bersihkan", "Rapikan label negara, jenjang, mapel; ubah absen dan survei jadi 0/1; hitung skor keterlibatan."],
  ["Siapkan fitur", "Angka distandarkan, kategori diubah dengan one-hot encoding."],
  ["Analisis", "Bandingkan 3 model klasifikasi, hitung skor risiko, kelompokkan siswa dengan K-Means."],
  ["Rekomendasi", "Ubah temuan jadi tindakan berskor untuk sekolah dan tiap siswa."],
];

type Kelompok = "Identitas" | "Akademik" | "Aktivitas LMS" | "Orang tua" | "Kehadiran" | "Target";
const KOLOM: { kolom: string; arti: string; kelompok: Kelompok; tipe: string }[] = [
  { kolom: "gender", arti: "Jenis kelamin siswa", kelompok: "Identitas", tipe: "Kategori" },
  { kolom: "NationalITy", arti: "Kewarganegaraan", kelompok: "Identitas", tipe: "Kategori" },
  { kolom: "PlaceofBirth", arti: "Tempat lahir", kelompok: "Identitas", tipe: "Kategori" },
  { kolom: "StageID", arti: "Jenjang: SD, SMP, SMA", kelompok: "Akademik", tipe: "Kategori" },
  { kolom: "GradeID", arti: "Tingkat kelas (G-02 sampai G-12)", kelompok: "Akademik", tipe: "Kategori" },
  { kolom: "SectionID", arti: "Rombongan belajar (A, B, C)", kelompok: "Akademik", tipe: "Kategori" },
  { kolom: "Topic", arti: "Mata pelajaran (12 mapel)", kelompok: "Akademik", tipe: "Kategori" },
  { kolom: "Semester", arti: "Semester ganjil atau genap", kelompok: "Akademik", tipe: "Kategori" },
  { kolom: "raisedhands", arti: "Jumlah angkat tangan di kelas", kelompok: "Aktivitas LMS", tipe: "Angka 0–100" },
  { kolom: "VisITedResources", arti: "Jumlah membuka materi", kelompok: "Aktivitas LMS", tipe: "Angka 0–100" },
  { kolom: "AnnouncementsView", arti: "Jumlah membaca pengumuman", kelompok: "Aktivitas LMS", tipe: "Angka 0–100" },
  { kolom: "Discussion", arti: "Jumlah ikut diskusi", kelompok: "Aktivitas LMS", tipe: "Angka 0–100" },
  { kolom: "Relation", arti: "Wali yang bertanggung jawab (ayah/ibu)", kelompok: "Orang tua", tipe: "Kategori" },
  { kolom: "ParentAnsweringSurvey", arti: "Wali mengisi survei sekolah", kelompok: "Orang tua", tipe: "Ya/Tidak" },
  { kolom: "ParentschoolSatisfaction", arti: "Kepuasan wali terhadap sekolah", kelompok: "Orang tua", tipe: "Puas/Kurang" },
  { kolom: "StudentAbsenceDays", arti: "Absen di bawah atau di atas 7 hari", kelompok: "Kehadiran", tipe: "Kategori" },
  { kolom: "Class", arti: "Label nilai: Rendah, Sedang, Tinggi", kelompok: "Target", tipe: "Label" },
];
const GRUP: Kelompok[] = ["Identitas", "Akademik", "Aktivitas LMS", "Orang tua", "Kehadiran", "Target"];

export default function Metodologi() {
  const { data } = useData();
  const meta = data.meta;
  const m = data.model;
  const k = data.kpi;
  const seg = data.segmen;
  const best = m.evaluasi.find((e: any) => e.model === m.terbaik);
  const rf = m.evaluasi.find((e: any) => e.model === "Random Forest");
  const dt = m.evaluasi.find((e: any) => e.model === "Decision Tree");
  const [open, setOpen] = useState(0);

  const methods: { t: string; tag: string; big: string; unit: string; cap: string; io: [string, ReactNode][] }[] = [
    {
      t: "Prediksi label nilai", tag: "Regresi logistik", big: fmt(best.cv_acc, 1), unit: "% akurat",
      cap: `F1 makro ${fmt(best.cv_f1, 1)}%, jauh di atas tebakan dasar ${fmt(m.baseline, 1)}%`,
      io: [
        ["Masukan", "4 aktivitas LMS, absen, peran dan kepuasan wali, jenjang, kelas, mapel, semester, dan data identitas."],
        ["Proses", "Model mempelajari peluang tiap siswa masuk label Rendah, Sedang, atau Tinggi dari kombinasi fitur."],
        ["Keluaran", "Peluang tiap label per siswa, dipakai untuk skor risiko dan simulator what-if."],
        ["Cara uji", `Validasi silang 5 lipatan pada ${meta.baris} siswa, plus data uji ${m.uji} siswa (recall Rendah ${fmt(m.recall_L, 0)}%).`],
      ],
    },
    {
      t: "Model pembanding", tag: "Decision tree · Random forest", big: fmt(rf.cv_acc, 1), unit: "% RF",
      cap: `Decision tree ${fmt(dt.cv_acc, 1)}%, random forest ${fmt(rf.cv_acc, 1)}%. Regresi logistik dipilih karena F1 tertinggi dan mudah dijelaskan.`,
      io: [
        ["Masukan", "Fitur yang sama dengan model utama."],
        ["Proses", "Decision tree membuat aturan bercabang; random forest menggabungkan 400 pohon."],
        ["Keluaran", "Skor akurasi dan F1 untuk dibandingkan secara adil."],
        ["Cara uji", "Protokol sama: validasi silang 5 lipatan bertingkat dan data uji yang sama."],
      ],
    },
    {
      t: "Skor risiko siswa", tag: "Peluang model", big: String(k.risiko_tinggi), unit: "siswa tinggi",
      cap: `${k.risiko_sedang} siswa lain di level sedang`,
      io: [
        ["Masukan", "Peluang Rendah dan Sedang dari model utama."],
        ["Proses", "Skor = (peluang Rendah + 0,35 × peluang Sedang) × 100. Skor 60 ke atas = risiko tinggi, 30–59 = sedang."],
        ["Keluaran", "Skor 0–100 per siswa di menu Monitoring Data."],
        ["Cara uji", "Peluang dihitung out-of-fold, jadi model tidak pernah menilai siswa yang ia pelajari."],
      ],
    },
    {
      t: "Segmentasi pola belajar", tag: "K-Means", big: String(seg.k), unit: "segmen",
      cap: seg.daftar.map((x: any) => x.nama).join(" · "),
      io: [
        ["Masukan", "4 aktivitas LMS yang sudah distandarkan."],
        ["Proses", "Siswa dikelompokkan berdasarkan kemiripan aktivitas, lalu tiap segmen dinamai dari pusatnya."],
        ["Keluaran", "Segmen keterlibatan beserta persentase nilai Rendah di tiap segmen."],
        ["Cara uji", `Silhouette score dibandingkan untuk k = 2 sampai 6; k = ${seg.k} dipilih karena paling mudah dipakai guru.`],
      ],
    },
    {
      t: "Rekomendasi", tag: "Aturan keputusan + skor", big: String(data.rekomendasi.length), unit: "tindakan",
      cap: "diurutkan dengan skor prioritas",
      io: [
        ["Masukan", "Skor risiko, faktor terlemah tiap siswa, dan pola data agregat."],
        ["Proses", "Aturan memilih tindakan (kehadiran, materi, partisipasi, wali) dan menghitung siswa yang dijangkau."],
        ["Keluaran", "Rekomendasi sekolah berskor dan tindakan utama per siswa."],
        ["Cara uji", "Skor = bobot kategori × (siswa risiko tinggi yang dijangkau ÷ semua siswa risiko tinggi) × 100."],
      ],
    },
  ];

  const answers: [string, string][] = [
    ["Masalah apa yang diselesaikan?", `Sekolah terlambat mengetahui siswa yang tertinggal. ${fmt(k.persen_rendah, 1)}% siswa bernilai Rendah, padahal tanda awalnya (absen berulang, jarang membuka materi) sudah terlihat lebih dulu.`],
    ["Siapa pengguna utama?", "Wakasek kurikulum, lalu wali kelas dan guru BK yang menjalankan intervensi, serta guru mata pelajaran."],
    ["Data apa yang diperlukan?", "Aktivitas LMS, absen, peran dan kepuasan wali, data akademik (jenjang, kelas, mapel, semester), dan label nilai."],
    ["Informasi apa yang ditampilkan?", "Ringkasan kondisi, 6 KPI bertarget, pola per mapel dan jenjang, daftar siswa berskor risiko, hasil model, segmen, dan rekomendasi."],
    ["Bagaimana sistem menganalisis?", `Pipeline Python membersihkan data, lalu membandingkan 3 model klasifikasi dan menjalankan K-Means. ${m.terbaik} terpilih dengan akurasi ${fmt(best.cv_acc, 1)}%.`],
    ["Bagaimana sistem merekomendasikan?", "Skor risiko digabung dengan faktor terlemah tiap siswa untuk memilih tindakan, lalu rekomendasi sekolah diurutkan dengan skor prioritas."],
    ["Bagaimana membantu keputusan?", "Wakasek melihat tindakan, bukti, dan dampaknya, lalu menguji skenario di simulasi what-if sebelum memutuskan program."],
  ];

  return (
    <div className="mm">
      {/* pembuka */}
      <section className="mm-hero">
        <div className="mm-hero-l">
          <div className="bracket">Sumber &amp; metode</div>
          <h1>Dari data mentah ke <span className="hl">keputusan</span></h1>
          <p>Halaman ini menjawab dari mana data berasal, bagaimana diolah, metode apa yang dipakai, dan seberapa bisa dipercaya hasilnya.</p>
          <Link to="/presentasi" className="btn"><PresentationChartIcon size={18} weight="bold" /> Buka mode presentasi</Link>
        </div>
        <div className="mm-src">
          <div className="mm-src-h"><DatabaseIcon size={14} weight="bold" /> Sumber data</div>
          <h3>Students' Academic Performance (xAPI-Edu-Data)</h3>
          <p>Kaggle · LMS Kalboard 360 · Amrieh, Hamtini &amp; Aljarah (2016)</p>
          <div className="mm-src-n">
            <div><b>{meta.baris}</b><span>siswa</span></div>
            <div><b>{meta.kolom}</b><span>kolom</span></div>
            <div><b>{meta.nilai_kosong}</b><span>nilai kosong</span></div>
          </div>
          <a href={KAGGLE} target="_blank" rel="noreferrer" className="mm-src-a">Buka di Kaggle <ArrowSquareOutIcon size={14} weight="bold" /></a>
        </div>
      </section>

      {/* 01 alur */}
      <Block n="01" t="Alur sistem" d="Lima tahap yang dijalankan pipeline Python setiap kali data diperbarui.">
        <ol className="mm-flow">
          {STEPS.map(([h, p], i) => (
            <li key={h}>
              <span className="ghost">{String(i + 1).padStart(2, "0")}</span>
              <b>{h}</b>
              <p>{p}</p>
            </li>
          ))}
        </ol>
      </Block>

      {/* 02 dataset */}
      <Block n="02" t="Isi dataset" d={`${meta.kolom} kolom asli, dikelompokkan menurut perannya dalam analisis.`}>
        <div className="mm-groups">
          {GRUP.map((g) => (
            <div key={g} className={g === "Target" ? "on" : ""}>
              <b>{KOLOM.filter((c) => c.kelompok === g).length}</b>
              <span>{g}</span>
            </div>
          ))}
        </div>
        <DataTable
          maxHeight="none"
          rows={KOLOM}
          rowKey={(c) => c.kolom}
          search={(c) => `${c.kolom} ${c.arti}`}
          searchLabel="Cari kolom atau artinya"
          filters={[{ label: "Kelompok", options: GRUP.map((g) => ({ value: g, label: g })), test: (c, v) => c.kelompok === v }]}
          cols={[
            { key: "kolom", label: "Kolom", sort: (c) => c.kolom, render: (c) => <span className="code">{c.kolom}</span> },
            { key: "arti", label: "Arti", render: (c) => c.arti },
            { key: "kelompok", label: "Kelompok", sort: (c) => c.kelompok, render: (c) => <span className="badge">{c.kelompok}</span> },
            { key: "tipe", label: "Tipe", render: (c) => c.tipe },
          ]}
        />
      </Block>

      {/* 03 metode */}
      <Block n="03" t="Metode kecerdasan" d="Pilih metode untuk melihat masukan, proses, keluaran, dan cara ujinya.">
        <div className="mm-acc">
          {methods.map((x, i) => (
            <div key={x.t} className={open === i ? "on" : ""}>
              <button className="mm-acc-row" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                <span className="n">{String(i + 1).padStart(2, "0")}</span>
                <span className="h">{x.t}</span>
                <span className="tag">{x.tag}</span>
                <span className="big">{x.big}<small>{x.unit}</small></span>
                <CaretDownIcon size={18} className="car" />
              </button>
              {open === i && (
                <div className="mm-acc-body">
                  <p className="cap">{x.cap}</p>
                  <dl>
                    {x.io.map(([kk, v]) => (
                      <div key={kk}><dt>{kk}</dt><dd>{v}</dd></div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          ))}
        </div>
      </Block>

      {/* 04 asumsi */}
      <Block n="04" t="Asumsi dan batasan" d="Hal yang perlu diketahui saat membaca angka di dashboard.">
        <ol className="mm-assume">
          <li>"Lulus KKM" diartikan sebagai nilai 70 ke atas, yaitu label Sedang atau Tinggi. Dataset tidak memuat nilai angka atau IPK.</li>
          <li>ID siswa (SIS-001 dan seterusnya) dibuat pipeline karena data asli anonim.</li>
          <li>Target KPI adalah asumsi kelompok untuk keperluan tugas, bukan standar resmi sekolah.</li>
          <li>{meta.duplikat} baris duplikat persis dipertahankan karena tanpa ID tidak bisa dipastikan sebagai siswa yang sama.</li>
          <li>Data berasal dari sekolah di luar Indonesia, sehingga pola yang ditemukan perlu diuji ulang sebelum dipakai di sekolah lain.</li>
          <li>Perkiraan dampak rekomendasi mengasumsikan program berhasil penuh, jadi angka itu alat bantu diskusi, bukan janji hasil.</li>
        </ol>
      </Block>

      {/* 05 jawaban */}
      <Block n="05" t="Jawaban 7 pertanyaan tugas" d="Jawaban singkat atas pertanyaan di dokumen tugas. Versi slide ada di mode presentasi.">
        <div className="mm-ans">
          {answers.map(([q, a], i) => (
            <div key={q}>
              <span className="e">{String(i + 1).padStart(2, "0")}</span>
              <h4>{q}</h4>
              <p>{a}</p>
            </div>
          ))}
          <Link to="/presentasi" className="mm-ans-cta">
            <PresentationChartIcon size={30} weight="duotone" />
            <b>Tampilkan sebagai presentasi</b>
            <span>9 slide · geser dengan tombol panah <ArrowRightIcon size={12} weight="bold" /></span>
          </Link>
        </div>
      </Block>
      <p className="mm-stamp">Data diolah {meta.dibangun}</p>
    </div>
  );
}

function Block({ n, t, d, children }: { n: string; t: string; d: string; children: ReactNode }) {
  return (
    <section className="mm-block">
      <div className="mm-label">
        <span className="n">{n}</span>
        <h2>{t}</h2>
        <p>{d}</p>
      </div>
      <div className="mm-main">{children}</div>
    </section>
  );
}
