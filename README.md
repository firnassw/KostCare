<div align="center">
  <img src="public/logo.svg" alt="KosCare — Sunrise Sanctuary Logo" width="108" />

  <h1>KosCare</h1>
  <p>
    <strong>Tidur teratur, dompet aman, orang tua tenang.</strong><br />
    Platform pemantauan kesehatan harian, nutrisi lokal, dan keuangan anak kos yang tersinkronisasi <em>real-time</em> dengan portal orang tua melalui Kode Pairing.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-15.3-252122?style=for-the-badge&logo=next.js&logoColor=F1E044" alt="Next.js 15.3" />
    <img src="https://img.shields.io/badge/React-19.1-252122?style=for-the-badge&logo=react&logoColor=91CEEF" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.9-252122?style=for-the-badge&logo=typescript&logoColor=F4F0EC" alt="TypeScript 5.9" />
    <img src="https://img.shields.io/badge/Drizzle_ORM-PostgreSQL_%7C_PGlite-18A857?style=for-the-badge&logo=postgresql&logoColor=FFFFFF" alt="Drizzle ORM" />
    <img src="https://img.shields.io/badge/Vitest-14_Tests_Passing-F1E044?style=for-the-badge&logo=vitest&logoColor=252122" alt="Vitest" />
  </p>

  <p>
    <a href="#-fitur-utama">Fitur Utama</a> •
    <a href="#-arsitektur--aliran-data">Arsitektur</a> •
    <a href="#-menjalankan-secara-lokal">Quick Start</a> •
    <a href="#-skema-database--api">Database & API</a> •
    <a href="#-pengujian">Pengujian</a>
  </p>
</div>

---

## Ringkasan

**KosCare v2.0** dirancang khusus untuk menjembatani keseharian mahasiswa rantau (*anak kos*) dan kekhawatiran keluarga di rumah. Mahasiswa cukup mengisi satu jurnal harian terpadu—mulai dari jam tidur, makan warteg/lokal, tagihan kos, hingga catatan tugas—sementara orang tua dapat memantau kondisi terkini lewat **Kode Pairing** 8 karakter tanpa perlu menelepon setiap malam.

> [!NOTE]
> Aplikasi mengusung sistem visual *editorial neo-brutalist zine* (`#F4F0EC` kertas hangat, `#252122` tinta espresso, aksen `#F1E044` / `#18A857` / `#91CEEF`) lengkap dengan dukungan mode terang & gelap serta kapabilitas **PWA** (*installable* + service worker shell cache).

<div align="center">
  <table>
    <tr>
      <td align="center" width="33%">
        <img src="public/assets/kos-desk.jpg" alt="Meja kos mahasiswa" width="240" /><br />
        <sub><strong>Jurnal Harian Anak Kos</strong><br />Tidur, kalori lokal &amp; suasana hati</sub>
      </td>
      <td align="center" width="33%">
        <img src="public/assets/student-mascot.jpg" alt="Potret mahasiswa KosCare" width="240" /><br />
        <sub><strong>Kemandirian &amp; Privasi Terjaga</strong><br />Catatan pribadi tetap aman di akun anak</sub>
      </td>
      <td align="center" width="33%">
        <img src="public/assets/parent-care.jpg" alt="Portal pantau orang tua" width="240" /><br />
        <sub><strong>Pantauan Tenang di Rumah</strong><br />Status sehat, kiriman &amp; pesan semangat</sub>
      </td>
    </tr>
  </table>
</div>

---

## ✨ Fitur Utama

### 1. Portal Mahasiswa (`/dashboard`)
- **Gamifikasi Stamina & Streak:** Menghitung skor stamina otomatis (`0–100%`) dari durasi tidur, keterpenuhan kalori, dan *mood* harian; level karakter meningkat seiring *streak* yang divalidasi orang tua.
- **Nutrisi Lokal & Kalkulator BMR/TDEE:** Tersedia **70+ menu khas mahasiswa** Indonesia (`food_master`), estimator komponen piring cepat, serta target kalori personal berbasis berat/tinggi/usia/aktivitas.
- **Dompet Kos Atomik & Safe Daily Limit:**
  - Pencatatan harga makan otomatis membuat entri transaksi terkait (`food_log_id`), dan menghapus log makanan otomatis membatalkan transaksi keuangannya.
  - Perhitungan batas aman pengeluaran harian (*Safe Daily Spend*), proyeksi ketahanan saldo akhir bulan, rincian kategori, dan ekspor laporan **CSV** (`/api/export/finance`).
  - Manajemen **Tagihan Kos Berulang** (`kos_bills`) dengan aksi *bayar langsung* dari saldo dompet, serta fitur **Ajukan Kebutuhan / Kiriman** (`care_requests`) ke orang tua.
- **To-Do List, Cycle Tracker Privat & SOS:** Daftar tugas harian, pelacak siklus khusus mahasiswi yang tidak pernah diekspos detailnya ke orang tua, serta tombol **SOS Darurat** instan.

### 2. Portal Orang Tua (`/monitor`)
- **Live Status & Tren 7 Hari:** Indikator kondisi (*Hijau / Kuning / Merah*) dan grafik stamina/tidur/kalori/pengeluaran mingguan via Recharts tanpa melanggar privasi medis anak.
- **Validasi Jurnal, Kiriman & Respon Permintaan:** Orang tua bisa memvalidasi jurnal anak dengan pesan semangat, mengirim uang saku (`allowance`) langsung ke Dompet Kos anak, serta menyetujui/menolak permintaan bantuan dana/barang (`care_requests`).
- **Rapor Bulanan & Chat Keluarga *Real-Time*:** Ringkasan rata-rata tidur, kalori harian, pengeluaran bulanan, mood dominan, serta peringatan **SOS Full-Screen** dan chat dua arah via **Server-Sent Events (SSE)**.

### 3. Halaman Pendukung & Aksesibilitas
- **`/` (Landing Page):** Pratinjau interaktif dua layar (*Layar Orang Tua* vs *Layar Mahasiswa*) yang bisa langsung dicoba tanpa login.
- **`/guide`:** Panduan penggunaan ringkas bagi mahasiswa dan orang tua.
- **`/login`:** Registrasi & login dengan pembuatan **Kode Pairing** unik otomatis serta sesi cookie `HttpOnly` JWT (`jose`) + hashing kata sandi `bcryptjs`.

---

## 🧭 Arsitektur & Aliran Data

```mermaid
flowchart LR
  M["Portal Mahasiswa<br/>/dashboard"] -->|REST + Zod| API["Next.js 15 App Router<br/>Route Handlers (/api/*)"]
  P["Portal Orang Tua<br/>/monitor"] -->|Kode Pairing + REST| API
  API <--> DB[("Drizzle ORM<br/>PostgreSQL / PGlite Lokal")]
  API -->|Broadcast Event| RT["SSE Stream<br/>/api/realtime/stream<br/>(+ Opsional Supabase Realtime)"]
  RT -->|Chat, Validasi & SOS| M
  RT -->|Chat & SOS Alert| P
```

---

## 🛠 Stack Teknologi

| Lapisan | Teknologi |
|---|---|
| **Framework & UI** | Next.js `15.3` (App Router), React `19.1`, TypeScript `5.9`, Tailwind CSS `3.4`, Lucide Icons |
| **Visualisasi Data** | Recharts `2.15` |
| **Database & ORM** | Drizzle ORM `0.41`, `postgres.js` (PostgreSQL / Supabase / Neon), `@electric-sql/pglite` (embedded lokal) |
| **Autentikasi & Validasi** | `jose` (JWT `HttpOnly`), `bcryptjs`, `zod` |
| **Real-Time & PWA** | Server-Sent Events (SSE), opsional `@supabase/supabase-js`, `manifest.json` + Service Worker (`sw.js`) |
| **Pengujian** | Vitest `3.1` (Unit & Integration Tests di atas PGlite in-memory) |

---

## 🚀 Menjalankan Secara Lokal

### Prasyarat
- **Node.js 20+** dan **npm**

### Opsi A — Zero-Config Lokal (Tanpa Install PostgreSQL Terpisah)
Secara *default*, jika `DATABASE_URL` tidak diatur atau menggunakan `pglite://`, KosCare otomatis membuat skema dan database lokal di `.koscare-db/`.

```bash
git clone https://github.com/firnassw/KostCare.git
cd KostCare
npm install
npm run db:seed
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

### Opsi B — PostgreSQL / Supabase / Neon
1. Salin file contoh konfigurasi environment:
   ```bash
   cp .env.example .env
   ```
2. Atur variabel berikut pada `.env`:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/kostcare"
   AUTH_SECRET="kunci-rahasia-minimal-32-karakter-acak"

   # Opsional untuk sinkronisasi Chat & SOS lintas instance (serverless / Vercel):
   NEXT_PUBLIC_SUPABASE_URL=""
   NEXT_PUBLIC_SUPABASE_ANON_KEY=""
   ```
3. Dorong skema Drizzle, isi 70 menu awal, lalu jalankan aplikasi:
   ```bash
   npm install
   npm run db:push
   npm run db:seed
   npm run dev
   ```

### Daftar Skrip NPM

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server development Next.js (`localhost:3000`) |
| `npm run build` | Build produksi Next.js |
| `npm run start` | Menjalankan server produksi hasil build |
| `npm run lint` | Pemeriksaan ESLint / Next lint |
| `npm run db:push` | Sinkronisasi skema Drizzle ke PostgreSQL |
| `npm run db:generate` | Generate file migrasi SQL dari `src/db/schema.ts` |
| `npm run db:migrate` | Eksekusi migrasi Drizzle |
| `npm run db:seed` | Mengisi master katalog makanan (`70` menu Indonesia) |
| `npm test` | Menjalankan seluruh suite tes Vitest |

---

## 🗄 Skema Database & API

<details>
<summary><strong>12 Tabel Utama di <code>src/db/schema.ts</code></strong></summary>

1. `users` — Profil akun, role (`mahasiswa` / `orangtua`), `pairing_code`, `no_sos`, streak
2. `daily_logs` — Tidur, nutrisi, mood, stamina, validasi & pesan semangat orang tua (unik per `user_id + tanggal`)
3. `food_master` — Katalog 70 menu lokal beserta kategori & kalorinya
4. `food_logs` — Riwayat makan harian mahasiswa (porsi, kalori, harga)
5. `transactions` — Ledger masuk/keluar Dompet Kos dengan kategori & referensi atomik `food_log_id`
6. `kos_bills` — Tagihan rutin bulanan anak kos dan status pembayaran per bulan
7. `care_requests` — Permintaan bantuan/kiriman mahasiswa beserta status respons orang tua
8. `calorie_targets` — Profil BMR/TDEE & target kalori harian mahasiswa
9. `todos` — Daftar tugas harian mahasiswa
10. `cycle_logs` — Pelacakan siklus privat khusus mahasiswi
11. `chats` — Riwayat percakapan antara mahasiswa dan orang tua
12. `sos_events` — Log kejadian darurat SOS (`active` / `resolved`)

</details>

<details>
<summary><strong>Ringkasan Endpoint Route Handlers (<code>src/app/api/*</code>)</strong></summary>

| Domain | Endpoint | Keterangan |
|---|---|---|
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/profile` | Autentikasi sesi cookie JWT & pembaruan profil |
| **Mahasiswa** | `GET /api/student/bootstrap`, `POST /api/student/journal`, `POST/DELETE /api/student/foods`, `POST /api/student/calorie-target` | Sinkronisasi awal dashboard, jurnal harian, nutrisi & BMR |
| **Keuangan** | `GET/POST/DELETE /api/student/finances`, `GET/POST/DELETE /api/student/bills`, `POST /api/student/bills/[id]/pay`, `GET /api/export/finance` | Dompet Kos, bayar tagihan otomatis & ekspor CSV |
| **Kebutuhan & Sosial** | `GET/POST/DELETE /api/student/requests`, `GET/POST/PATCH/DELETE /api/student/todos`, `GET/POST/DELETE /api/student/cycle`, `POST /api/student/sos` | Pengajuan ke orang tua, tugas, siklus privat & tombol SOS |
| **Orang Tua** | `POST /api/parent/pair`, `GET /api/parent/status`, `POST /api/parent/validate`, `POST /api/parent/allowance`, `POST /api/parent/requests/[id]/respond`, `GET /api/parent/report`, `POST /api/parent/sos/resolve` | Pairing anak, pemantauan, validasi streak, kirim uang & rapor |
| **Real-Time** | `GET/POST /api/chat`, `GET /api/realtime/stream` | Pesan keluarga dan stream Server-Sent Events |

</details>

---

## 📂 Struktur Proyek

```text
KostCare/
├── public/
│   ├── assets/               # Foto & ilustrasi editorial (kos-desk, parent-care, student-mascot)
│   ├── logo.svg              # Logo utama Sunrise Sanctuary (SVG 256×256)
│   ├── manifest.json         # Konfigurasi PWA
│   └── sw.js                 # Service worker shell cache
├── src/
│   ├── app/
│   │   ├── api/              # Next.js Route Handlers (Auth, Student, Parent, Realtime, Export)
│   │   ├── dashboard/        # Portal Mahasiswa
│   │   ├── monitor/          # Portal Orang Tua
│   │   ├── guide/            # Halaman Panduan
│   │   ├── login/            # Halaman Masuk & Daftar
│   │   └── page.tsx          # Landing Page
│   ├── components/
│   │   ├── shared/           # Navbar, ChatWidget, Modal, LandingPreview, ZineStickers
│   │   └── student/          # CharacterCard, DailyJournal, NutritionCard, WalletCard, TodoCard
│   ├── db/                   # Skema Drizzle ORM, koneksi PGlite/Postgres, seeder & tes integrasi
│   └── lib/                  # Auth, helper kesehatan, kalender/insights finansial, validator Zod
└── design.md                 # Panduan ringkas token desain & aset
```

---

## 🧪 Pengujian

```bash
# Type-check TypeScript
npx tsc --noEmit

# Menjalankan suite unit & integration tests (Vitest + PGlite)
npm test
```

Suite pengujian mencakup:
- `src/lib/health.test.ts` — Perhitungan BMR/TDEE & skor stamina harian.
- `src/lib/insights.test.ts` — Kalkulasi batas aman harian (*Safe Daily Spend*) dan proyeksi saldo bulanan.
- `src/db/integration.test.ts` — Integrasi atomik makanan–transaksi, tagihan, validasi orang tua, dan isolasi database.

---

<p align="center">
  Dibuat untuk kehidupan anak kos yang lebih sehat, terencana, dan tenang bersama keluarga.
</p>
