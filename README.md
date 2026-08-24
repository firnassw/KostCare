# 🌿 KosCare — Health & Finance Operating System

[![Stack: PHP & MySQL](https://img.shields.io/badge/Backend-PHP%20%7C%20MySQL-777BB4?style=flat-square&logo=php&logoColor=white)]()
[![Frontend: Bootstrap 5](https://img.shields.io/badge/Frontend-Bootstrap%205%20%7C%20Vanilla%20JS-7952B3?style=flat-square&logo=bootstrap&logoColor=white)]()
[![Event: TechSprint Innovation](https://img.shields.io/badge/Competition-TechSprint%202026-20c997?style=flat-square)]()
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

> **"Hidup Sehat di Kos. Tenang untuk Keluarga."**  
> Platform komprehensif untuk mendampingi gaya hidup mandiri mahasiswa melalui pemantauan nutrisi, stamina, arus kas harian, serta integrasi pemantauan jarak jauh real-time bersama orang tua.

---

## 📌 Latar Belakang Masalah

Transisi menuju kehidupan mandiri sering kali menghadirkan tantangan ganda bagi anak kos: ketidakteraturan pola tidur/makan serta pengelolaan uang saku yang tidak terkontrol. Di sisi lain, orang tua kerap merasa cemas akan kondisi kesehatan dan keselamatan anak di perantauan tanpa adanya kanal komunikasi yang terstruktur.

**KosCare** hadir sebagai solusi terintegrasi yang menggabungkan pelacakan gaya hidup berbasis gamifikasi (*Health & Finance OS*) dengan sistem pemantauan keluarga transparan melalui sinkronisasi *Pairing Code*.

---

## ✨ Fitur Unggulan

### 👨‍🎓 Portal Mahasiswa
* **Gamifikasi Stamina & Streak:** Mengonversi durasi istirahat dan nutrisi harian menjadi persentase stamina karakter serta mempertahankan *daily streak*.
* **Smart Nutrition & Target Kalori (BMR/TDEE):** Kalkulator kebutuhan kalori otomatis berdasarkan profil fisik (*cutting, maintenance, bulking*) disertai integrasi 50+ basis data makanan lokal.
* **Auto-Deduct Dompet Kos:** Pencatatan konsumsi makan otomatis memotong saldo dompet kos, dilengkapi visualisasi pengeluaran mingguan/bulanan dan ekspor laporan CSV.
* **Fitur Pelacak Siklus (Khusus Mahasiswi):** Pencatatan siklus menstruasi privat dengan estimasi 28 hari dan penyamaran status otomatis di portal keluarga.
* **Tombol Darurat (SOS):** Pengiriman sinyal bahaya instan beserta alasan darurat (*Medis, Keamanan, Urgensi*) ke portal orang tua.
* **To-Do List Terintegrasi:** Manajemen daftar tugas harian kuliah.

### 🛡️ Portal Orang Tua
* **Pairing Tanpa Registrasi Rumit:** Akses instan hanya dengan memasukkan *Pairing Code* unik milik mahasiswa.
* **Indikator Status 3 Warna:** Algoritma status visual (Hijau = Aman, Kuning = Perhatian, Merah = Peringatan Dini) berdasarkan tren tidur dan asupan.
* **Validasi & Semangat Harian:** Fitur apresiasi orang tua untuk mengaktifkan streak anak setelah pengisian jurnal harian.
* **Alarm SOS Fullscreen:** Notifikasi darurat layar penuh disertai tombol panggilan telepon langsung (*direct call*).
* **Rapor Bulanan Terpadu:** Ringkasan bulanan mencakup pengeluaran total, rata-rata kalori, durasi tidur, dan mood dominan.

### 💬 Fitur Bersama
* **Internal Family Chat:** Obrolan dua arah dengan pembaruan otomatis tanpa membebani aplikasi pesan pihak ketiga.
* **Theme Switching:** Antarmuka modern bernuansa *Dark Glassmorphism* dengan dukungan *Light Mode*.
* **Interactive Onboarding Tour:** Panduan interaktif terpandu menggunakan *Intro.js*.

---

## 🏗️ Arsitektur & Teknologi

* **Backend & API:** PHP Native (REST-style JSON responses via `api.php`)[cite: 4]
* **Database:** MySQL / MariaDB via MySQLi
* **Frontend:** HTML5, Modern CSS (Glassmorphism design tokens), Bootstrap 5.3[cite: 2]
* **Visualisasi Data:** Chart.js[cite: 2]
* **Komponen Interaktif:** Intro.js, Font Awesome 6[cite: 2]

---

## 🗄️ Struktur Basis Data

Aplikasi mengelola tabel-tabel utama secara otomatis dan terstruktur[cite: 4]:
* `users` — Data akun mahasiswa, pairing code, status darurat, kontak SOS, dan streak[cite: 4].
* `daily_logs` — Catatan jam tidur harian, mood, status validasi, dan pesan penyemangat[cite: 4].
* `keuangan` — Riwayat pencatatan transaksi pemasukan dan pengeluaran[cite: 4].
* `master_makanan` & `riwayat_makanan` — Bank data kalori makanan dan log konsumsi harian[cite: 4].
* `target_kalori_users` — Data antropometri (BB, TB, Umur, Gender, Goal) dan target kalori harian[cite: 4].
* `chats` — Log pesan obrolan antara mahasiswa dan orang tua[cite: 4].
* `todo_list` — Daftar rencana harian mahasiswa[cite: 4].
* `menstrual_logs` — Rekam jejak siklus menstruasi secara privat[cite: 4].

---

## 🚀 Panduan Instalasi Lokal

### 1. Prasyarat
* Web Server (XAMPP / Laragon / LAMP stack)
* PHP versi 7.4 atau lebih baru
* MySQL / MariaDB

### 2. Konfigurasi Database
1. Buka phpMyAdmin atau terminal MySQL, lalu buat database baru:
   ```sql
   CREATE DATABASE kostcare;
