<p align="center">
  <img src="public/logo.svg" alt="KosCare Logo" width="120" />
</p>

<h2 align="center">KosCare — Health & Finance OS for Boarding Students</h2>

<p align="center">
  Next.js App Router · TypeScript · Tailwind CSS · Drizzle ORM · PostgreSQL · PWA
</p>

---

## 1. Ikhtisar Proyek

**KosCare v2.0** adalah platform manajemen gaya hidup sehat dan keuangan mahasiswa rantau (anak kos) yang menghubungkan **Portal Mahasiswa (`/dashboard`)** dan **Portal Orang Tua (`/monitor`)** secara *real-time* melalui **Kode Pairing**.

> Kode versi PHP/MySQLi sebelumnya tetap diarsipkan di folder [`legacy-php/`](./legacy-php).

---

## 2. Fitur Utama

- **Portal Mahasiswa (`/dashboard`)**
  - **Character & Stamina Gamification:** Skor stamina otomatis (0–100%) dari jam tidur, kecukupan kalori, dan mood harian; level karakter naik seiring streak tervalidasi.
  - **Nutrisi & Auto-Finance:** 60+ menu lokal + kalkulator BMR/TDEE. Pencatatan harga makan otomatis tercatat ke Dompet Kos, dan penghapusan makanan ikut menghapus transaksi terkait secara atomik.
  - **Dompet Kos & CSV:** Saldo bulanan akurat (terfilter bulan & tahun), grafik pengeluaran 7 hari, riwayat transaksi, dan ekspor laporan `.csv`.
  - **To-Do List, Cycle Tracker & SOS:** Pencatat tugas harian, pelacak siklus privat khusus mahasiswi, dan tombol darurat SOS instan.
- **Portal Orang Tua (`/monitor`)**
  - **Live Status Indicator & Grafik 7 Hari:** Indikator Hijau/Kuning/Merah dengan privasi siklus tetap tersamarkan.
  - **Validasi Jurnal & Pesan Semangat:** Menyalakan streak anak beserta notifikasi *real-time*.
  - **Rapor Bulanan Lengkap:** Total pengeluaran, rata-rata kalori harian, rata-rata tidur, dan mood dominan.
  - **SOS Full-Screen Alert & Chat Keluarga:** Terhubung *real-time* melalui Server-Sent Events (`/api/realtime/stream`).

---

## 3. Menjalankan Secara Lokal

1. Salin konfigurasi environment:
   ```bash
   cp .env.example .env
   ```
2. Isi `DATABASE_URL` (PostgreSQL / Supabase / Neon) dan `AUTH_SECRET`.
3. Install dependencies, jalankan migrasi & seed database:
   ```bash
   npm install
   npm run db:push
   npm run db:seed
   ```
4. Jalankan server development:
   ```bash
   npm run dev
   ```
5. Jalankan test:
   ```bash
   npm test
   ```
