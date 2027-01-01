/* Penjelasan tiap halaman dashboard untuk aksi cepat "Jelaskan halaman ini". */
export type Explain = { path: string; judul: string; komponen: string; ringkas: string; tampil: string[]; baca: string[]; jawab: string };

export const EXPLAIN: Explain[] = [
  {
    path: "/dashboard", judul: "Ringkasan", komponen: "Dashboard Overview",
    ringkas: "Gambaran kondisi akademik seluruh siswa: kelulusan KKM, siswa berisiko, kehadiran, dan tindakan yang paling mendesak.",
    tampil: ["Empat angka utama: lulus KKM, siswa risiko tinggi, absen lebih dari 7 hari, keterlibatan LMS.", "Distribusi label nilai per jenjang.", "Tiga rekomendasi prioritas tertinggi dan ringkasan hasil model.", "Status 6 KPI dan daftar siswa dengan skor risiko tertinggi."],
    baca: ["Kartu bergradasi merah muda ke lavender adalah indikator terpenting: persentase siswa lulus KKM.", "Biru keunguan = nilai Tinggi, lilac = Sedang, merah muda = Rendah.", "Skor risiko 0–100: makin tinggi makin perlu dibantu."],
    jawab: "Bagaimana kondisi akademik sekarang, dan siapa yang harus dibantu lebih dulu?",
  },
  {
    path: "/dashboard/kpi", judul: "Monitoring KPI", komponen: "KPI Monitoring",
    ringkas: "Enam indikator kinerja akademik dengan target, status, dan rinciannya per jenjang, semester, dan mapel.",
    tampil: ["Kartu KPI dengan nilai, bilah pencapaian, dan status terhadap target.", "Perbandingan KPI terpilih per jenjang dan per mata pelajaran.", "Rincian nilai per semester dan selisih terhadap target."],
    baca: ["Garis hitam tegak di bilah adalah posisi target.", "Biru = sesuai target, ungu = mendekati (selisih ≤ 15%), merah muda = di bawah target.", "Absen lebih dari 7 hari makin rendah makin baik; KPI lain makin tinggi makin baik."],
    jawab: "Indikator mana yang sudah aman dan mana yang perlu ditangani?",
  },
  {
    path: "/dashboard/visualisasi", judul: "Visualisasi Data", komponen: "Data Visualization",
    ringkas: "Pola nilai dan perilaku belajar siswa dalam bentuk grafik yang bisa disaring per jenjang dan semester.",
    tampil: ["Label nilai per mata pelajaran.", "Sebaran skor keterlibatan LMS.", "Hubungan akses materi dan angkat tangan per siswa.", "Pengaruh kehadiran dan peran orang tua, serta korelasi tiap faktor."],
    baca: ["Filter di atas berlaku untuk semua grafik kecuali korelasi.", "Pada grafik 100%, bandingkan panjang bagian merah muda (nilai Rendah) antar kelompok.", "Korelasi mendekati 1 berarti makin tinggi faktor, makin tinggi nilai."],
    jawab: "Pola apa yang membedakan siswa bernilai Tinggi dan Rendah?",
  },
  {
    path: "/dashboard/monitoring", judul: "Monitoring Data", komponen: "Data Monitoring",
    ringkas: "Tabel 480 siswa dengan skor risiko, label nilai aktual dan prediksi, serta rekomendasi utama tiap siswa.",
    tampil: ["Ringkasan jumlah siswa per level risiko.", "Tabel siswa yang bisa dicari, disaring, dan diurutkan.", "Profil siswa: peluang tiap label, aktivitas LMS dibanding acuan, dan tindakan."],
    baca: ["Skor risiko = peluang Rendah + 0,35 × peluang Sedang.", "Peluang dihitung dengan validasi silang, jadi model tidak pernah melihat siswa itu saat dilatih.", "Klik ID siswa untuk membuka profilnya."],
    jawab: "Siswa mana yang perlu dipantau minggu ini, dan kenapa?",
  },
  {
    path: "/dashboard/analisis", judul: "Analisis Cerdas", komponen: "Intelligent Analysis",
    ringkas: "Tiga metode yang mengubah data menjadi informasi: klasifikasi nilai, faktor berpengaruh, dan segmentasi pola belajar.",
    tampil: ["Perbandingan 3 model dan matriks konfusi model terpilih.", "Faktor paling berpengaruh (permutation importance).", "Segmen K-Means beserta profil aktivitasnya."],
    baca: ["Recall Rendah = persentase siswa bernilai Rendah yang tertangkap model.", "Acuan tanpa model adalah akurasi kalau selalu menebak label terbanyak.", "Segmen Kurang terlibat berisi 62% siswa bernilai Rendah, sedangkan segmen Sangat terlibat tidak berisi siswa bernilai Rendah (0%)."],
    jawab: "Seberapa bisa dipercaya prediksinya, dan faktor apa yang paling menentukan?",
  },
  {
    path: "/dashboard/rekomendasi", judul: "Rekomendasi", komponen: "Decision Support",
    ringkas: "Simulasi what-if untuk satu siswa dan daftar rekomendasi sekolah yang diurutkan skor prioritas.",
    tampil: ["Simulator: ubah aktivitas dan kondisi siswa, model langsung menghitung skor risiko.", "Faktor terbesar dan saran tindakan.", "8 rekomendasi dengan bukti data dan perkiraan dampak."],
    baca: ["Skor prioritas = bobot kategori × porsi siswa risiko tinggi yang dijangkau × 100.", "Perkiraan dampak dihitung dengan asumsi program berhasil penuh.", "Tanda selesai disimpan di browser ini saja."],
    jawab: "Program mana yang dijalankan lebih dulu, dan apa dampaknya?",
  },
  {
    path: "/dashboard/metodologi", judul: "Sumber & Metode", komponen: "Pendukung",
    ringkas: "Dari mana data berasal, bagaimana diolah, algoritma yang dipakai, dan jawaban 7 pertanyaan tugas.",
    tampil: ["Kualitas dan isi dataset.", "Alur pengolahan data sampai rekomendasi.", "Penjelasan algoritma dan asumsi."],
    baca: ["Semua angka dihasilkan pipeline Python dari CSV yang sama.", "Target KPI adalah asumsi kelompok, bukan angka resmi sekolah."],
    jawab: "Bagaimana sistem memperoleh data, mengolahnya, dan menghasilkan informasi cerdas?",
  },
];

export const explainFor = (path: string) =>
  [...EXPLAIN].reverse().find((e) => (e.path === "/dashboard" ? path === "/dashboard" || path === "/dashboard/" : path.startsWith(e.path))) ?? EXPLAIN[0];
