# GeoPresensi MAN Kota Lhokseumawe (v2)

Aplikasi web sistem presensi berbasis *Geofencing* (lokasi GPS dan radius area) yang dirancang khusus untuk guru dan tenaga kependidikan (tendik) di **MAN Kota Lhokseumawe**. Versi 2 (v2) ini hadir dengan struktur kode modular yang lebih rapi, terorganisir, dan mudah dikembangkan.

---

## 🚀 Fitur Utama

### 👩‍🏫 Untuk Guru & Tendik (User)
* **Presensi Berbasis GPS (*Clock-In & Clock-Out*):** Melakukan presensi masuk dan pulang secara real-time.
* **Validasi Radius Sekolah (*Geofencing*):** Tombol presensi otomatis terkunci jika pengguna berada di luar radius area sekolah yang telah ditentukan.
* **Peta Interaktif:** Memantau posisi perangkat pengguna secara langsung menggunakan integrasi *Leaflet.js*.
* **Riwayat Kehadiran:** Melihat rekam jejak status kehadiran harian (Tepat Waktu / Terlambat).

### 🛠️ Untuk Admin
* **Manajemen Pengguna:** Menambah, mengedit, dan menghapus data akun guru serta tendik yang tersinkronisasi otomatis dengan basis data.
* **Pengaturan Lokasi & Radius:** Mengatur titik koordinat pusat madrasah dan luas radius validasi langsung dari peta interaktif admin.
* **Rekapitulasi & Laporan:** Memfilter data kehadiran berdasarkan rentang tanggal tertentu serta mengekspornya ke format **Excel (.xlsx)** dan **PDF**.

---

## 🛠️ Teknologi yang Digunakan

* **Frontend:** HTML5, Tailwind CSS (Styling), JavaScript (Modular ES6)
* **Peta & Geolokasi:** Leaflet.js, OpenStreetMap API
* **Backend & Database:** Supabase (Authentication, PostgreSQL Database)
* **Library Pendukung:** SheetJS (XLSX), jsPDF & jsPDF-AutoTable

---

## 📂 Struktur Direktori Proyek (v2)

```text
geopresensi-man-lhokseumawe-v2/
├── css/
│   └── styles.css
├── js/
│   ├── app.js               # Titik masuk utama aplikasi & router
│   ├── adminDashboard.js    # Logika panel admin & manajemen data
│   ├── userDashboard.js     # Logika presensi & peta pengguna
│   ├── office.js            # Pengaturan koordinat & radius kantor
│   ├── state.js             # Manajemen state global aplikasi
│   ├── supabase.js          # Inisialisasi klien Supabase
│   └── utils.js             # Fungsi pembantu (format tanggal, dll)
├── sql/
│   └── supabase.sql         # Skema database PostgreSQL
└── index.html               # Halaman utama aplikasi (Single Page Application)

⚙️ Cara Instalasi & Menjalankan Lokal
Clone repository ini:

Bash
git clone [https://github.com/subhanjanura/geopresensi-man-lhokseumawe-v2.git](https://github.com/subhanjanura/geopresensi-man-lhokseumawe-v2.git)
Buka folder proyek menggunakan teks editor seperti VS Code.

Konfigurasi Supabase:

Pastikan Anda mengeksekusi skema SQL yang ada di dalam folder sql/supabase.sql pada proyek Supabase Anda.

Periksa kredensial URL dan Anon Key Supabase Anda di dalam file inisialisasi.

Jalankan Aplikasi:

Gunakan ekstensi Live Server di VS Code untuk membuka file index.html secara lokal di browser Anda.

🌐 Deployment (GitHub Pages)
Aplikasi ini mendukung deployment statis melalui GitHub Pages:

Masuk ke halaman repository GitHub Anda.

Buka menu Settings > Pages.

Pada bagian Build and deployment, pilih branch main dan folder / (root), lalu klik Save.

Aplikasi akan dapat diakses secara online melalui tautan yang diberikan oleh GitHub.

👨‍💻 Pengembang
Dikelola oleh Subhan Janura, S.T

Manajemen Layanan Teknologi Informasi & TIK - MAN Kota Lhokseumawe