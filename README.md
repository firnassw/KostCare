<p align="center">
  <img src="1bf4915b-2216-4bc7-97ff-5fc9f0b65e24_removalai_preview.png" alt="KosCare Logo" width="360">
</p>

<h3 align="center">🌿 Health & Finance Operating System for Boarding Students</h3>

<p align="center">
  <a href="https://kostcare.my.id"><img src="https://img.shields.io/badge/Live_Demo-kostcare.my.id-20c997?style=flat-square&logo=google-chrome&logoColor=white" alt="Live Demo"></a>
  <img src="https://img.shields.io/badge/Stack-PHP%20%7C%20MySQL%20%7C%20Bootstrap%205-777BB4?style=flat-square" alt="Tech Stack">
  <img src="https://img.shields.io/badge/Competition-TechSprint%20Innovation%20Cup%202026-blue?style=flat-square" alt="Competition">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green.svg?style=flat-square" alt="License"></a>
</p>

---

## 1. Ikhtisar Proyek

**KosCare** adalah platform manajemen gaya hidup mandiri yang dirancang khusus untuk mahasiswa rantau (anak kos). Sistem ini mengintegrasikan pelacakan nutrisi, jam tidur, dan arus kas harian ke dalam satu dasbor *gamifikasi*. Di saat yang sama, aplikasi ini menyediakan kanal pemantauan jarak jauh yang aman dan *real-time* bagi orang tua melalui sistem *Pairing Code*.

**Tujuan Utama:** Menjaga kesehatan fisik dan finansial mahasiswa agar tetap terukur, sekaligus memberikan ketenangan pikiran (*peace of mind*) bagi keluarga di rumah.

---

## 2. Fitur Utama

Sistem ini memisahkan otorisasi dan antarmuka untuk dua peran pengguna utama, memastikan privasi dan fungsi yang tepat sasaran:

*   **👨‍🎓 Portal Mahasiswa (Student OS)**
    *   **Health & Stamina Gamification:** Membangun kebiasaan (*streak*) dari catatan tidur dan mood harian yang dikonversi menjadi level stamina.
    *   **Smart Nutrition & Auto-Finance:** Kalkulator kalori (BMR/TDEE) dengan +50 menu lokal. Input harga makan otomatis memotong saldo *Dompet Kos*.
    *   **SOS Emergency System:** Tombol darurat layar penuh untuk mengirim sinyal urgensi (medis/keamanan) seketika ke portal keluarga.
    *   **To-Do List & Cycle Tracker:** Manajemen tugas harian serta fitur opsional pencatat siklus privat khusus mahasiswi.
*   **🛡️ Portal Orang Tua (Family Monitor)**
    *   **Live Status Indicator:** Visualisasi kondisi anak (Hijau/Kuning/Merah) berdasarkan algoritma tren tidur, kalori, dan *mood* 7 hari terakhir.
    *   **Validasi Harian:** Otoritas untuk memvalidasi jurnal anak dan mengirimkan pesan penyemangat (*cheers*) untuk mempertahankan *streak*.
    *   **Rapor Bulanan:** Ringkasan analitik mencakup total pengeluaran, rata-rata jam istirahat, dan tren emosional anak.

---

## 3. Alur Kerja & Arsitektur

Aplikasi ini dibangun menggunakan arsitektur *Monolithic* ringan yang berfokus pada kecepatan respons dan keandalan data lintas platform.

```text
[ Mahasiswa ] ➔ Login / Daftar ➔ Dapatkan Kode Pairing Unik (KOS-XXXX)
       │
       ├─➔ Input Jurnal (Tidur, Makan, Finansial, Mood)
       │         │
       │         └─➔ [ Orang Tua Input Kode ] ➔ Monitor Indikator Status & Grafik
       │                                              │
       │                                              └─➔ Validasi Jurnal & Kirim Pesan
       │                                                        │
       └─◄─────────── Stamina Pulih, Streak Bertambah, Notifikasi Diterima ───┘
