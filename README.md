# Sinau · Academic Intelligence Dashboard

Dashboard Sistem Informasi Cerdas untuk **memantau kinerja siswa, kehadiran, dan keterlibatan belajar, lalu mendeteksi dini siswa yang berisiko** mendapat nilai di bawah KKM. Dibuat untuk Tugas Proyek Sistem Informasi Cerdas (domain *Academic Intelligence*).

Aplikasi terdiri dari **landing page** → **login** → **dashboard 6 komponen wajib** + halaman Sumber & Metode, serta **presentasi 9 slide** di `#/presentasi` (navigasi dengan tombol panah).

| Komponen tugas | Menu di dashboard | Isi utama |
|---|---|---|
| Dashboard Overview | Dashboard Overview | Persentase lulus KKM, distribusi kinerja, 4 KPI ringkas, kinerja per jenjang, 6 siswa risiko tertinggi, segmen |
| KPI Monitoring | KPI Monitoring | 6 indikator dengan target, proporsi nilai Rendah per mapel, perbandingan semester, KPI per jenjang |
| Data Visualization | Data Visualization | Filter jenjang & semester, kinerja per mapel, sebaran keterlibatan, scatter, kehadiran & peran wali, korelasi |
| Data Monitoring | Data Monitoring | Tabel 480 siswa, pencarian, filter, urutan, skor risiko, profil siswa, unduh CSV |
| Intelligent Analysis | Intelligent Analysis | Perbandingan 3 model, matriks kebingungan, faktor berpengaruh, K-Means, simulator prediksi |
| Decision Support / Recommendation | Decision Support | 5 rekomendasi sekolah, simulasi dampak program, daftar intervensi per siswa (CSV) |

Akun demo (login hanya simulasi di browser): `wakasek@sinau.sch.id` / `sinau2027`.

## Dataset

**Students' Academic Performance Dataset (xAPI-Edu-Data)**, dikumpulkan dari LMS Kalboard 360 oleh Amrieh, Hamtini & Aljarah (2016), tersedia publik di Kaggle. File: [`data/xAPI-Edu-Data.csv`](data/xAPI-Edu-Data.csv).

- 480 siswa × 17 kolom, tanpa nilai kosong, data tingkat sekolah (SD–SMA).
- Target `Class`: **Rendah** (0–69), **Sedang** (70–89), **Tinggi** (90–100).
- Fitur: aktivitas LMS (`raisedhands`, `VisITedResources`, `AnnouncementsView`, `Discussion`), absen (`StudentAbsenceDays`), peran orang tua (`ParentAnsweringSurvey`, `ParentschoolSatisfaction`), demografi dan akademik.

Asumsi yang dipakai:
- Data tidak punya kolom IPK; kinerja diukur dari label `Class`. "Lulus KKM" = nilai ≥ 70 (Sedang atau Tinggi).
- ID siswa `SIS-001` dst. dibuat pipeline karena data asli anonim.
- Target KPI (mis. lulus KKM ≥ 85%) adalah asumsi kelompok untuk simulasi kebijakan.
- Perbandingan semester dibaca sebagai beda kelompok siswa, bukan tren waktu.

## Cara kerja sistem

```
CSV LMS ──► pembersihan & fitur ──► 3 model klasifikasi (CV 5 lipatan) ──► skor risiko out-of-fold
                                 └► K-Means (segmen pola belajar)      └► aturan rekomendasi ──► insights.json ──► dashboard React
```

1. **Memperoleh data**: CSV ekspor LMS dibaca dengan pandas.
2. **Mengolah data**: label dirapikan, absen/survei/kepuasan diubah jadi 0/1, skor keterlibatan = rata-rata 4 aktivitas; StandardScaler untuk angka, one-hot encoding untuk kategori.
3. **Menganalisis**: Regresi Logistik, Decision Tree, dan Random Forest dibandingkan dengan validasi silang 5 lipatan. Model dengan F1 makro tertinggi dipakai. Peluang tiap siswa dihitung *out-of-fold* (`cross_val_predict`). Permutation importance menjelaskan faktor; K-Means mengelompokkan perilaku.
4. **Merekomendasikan**: skor risiko = P(Rendah) + 0,35 × P(Sedang), skala 0–100. Tindakan dipilih dari faktor terlemah siswa dibanding median siswa bernilai Tinggi.

Hasil saat ini (lihat menu Intelligent Analysis untuk angka lengkap):

| Model | Akurasi CV | F1 makro CV |
|---|---|---|
| **Regresi Logistik (dipakai)** | 78,5% ± 6,9 | 79,2% |
| Random Forest | 77,5% ± 4,5 | 77,9% |
| Decision Tree | 69,6% ± 3,3 | 70,7% |

Acuan tanpa model (selalu menebak kelas terbanyak): 44,0%. Recall siswa bernilai Rendah pada data uji: 80%.

## Gaya desain

Landing page, halaman masuk, presentasi, dan dashboard memakai satu gaya yang sama: Outfit, kartu putih lembut dengan sudut bulat besar, latar abu kebiruan, dan gradasi merah muda ke lavender (`#F08DAF` → `#C596CF` → `#8E9CDB`). Struktur isi dashboard mengikuti dashboard Haulmark (proyek SIC sebelumnya), dengan topik dan data akademik:

- **Struktur isi (dari Haulmark)**: kartu KPI dengan target, simulator what-if dengan panel skor, kartu rekomendasi bernomor dengan skor prioritas dan tombol "Tandai selesai", simulasi dampak program, tabel dengan cari, filter, urut, dan halaman, serta laci profil siswa.
- **Tampilan (dari landing page)**: menu samping berupa kartu mengambang dengan menu aktif bergradasi, judul halaman dengan kata terakhir bergradasi, tombol dan label berbentuk pil, kartu KPI utama bergradasi.
- **Warna label nilai**: Tinggi biru keunguan `#6C7CE0`, Sedang lilac `#C9A6E0`, Rendah merah muda `#E3608E`. Status KPI: biru sesuai target, ungu mendekati, merah muda di bawah target.
- **Bantuan**: tombol aksi cepat (jelaskan halaman ini, ke rekomendasi, presentasi, sumber & metode) dan pop up sumber data sekali setelah login.
- **Mode terang dan gelap**: tombol bulan/matahari di kanan atas dashboard. Pergantian tema memakai animasi lingkaran (View Transitions), dengan efek pudar di browser yang belum mendukungnya. Warna grafik ikut berganti.
- **Responsif**: menu samping menjadi laci di HP, kartu dan grafik tersusun satu kolom.

## Menjalankan

```bash
# 1. (opsional) bangun ulang insights dari CSV
pip install -r pipeline/requirements.txt
python pipeline/build_insights.py data/xAPI-Edu-Data.csv app/public/data/insights.json

# 2. jalankan aplikasi
cd app
npm ci
npm run dev      # http://localhost:5173
npm test         # 14 pengujian halaman, interaksi, dan model
npm run build    # hasil di app/dist
```

## Deploy ke Vercel

Repo sudah berisi `vercel.json`. Di Vercel pilih **Add New → Project**, impor repo ini, lalu **Deploy** tanpa mengubah pengaturan.

## Struktur

```
app/                 React + TypeScript + Vite + Recharts
  public/data/       insights.json hasil pipeline
  src/pages/         Landing, Login, Presentasi
  src/dash/          6 komponen dashboard + Metodologi
pipeline/            build_insights.py (pandas, scikit-learn)
data/                xAPI-Edu-Data.csv
```
