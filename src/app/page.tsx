import Link from "next/link";
import { ArrowRight, BellRing, Check, Flame, ShieldCheck, Utensils, Wallet } from "lucide-react";
import { LandingPreview } from "@/components/shared/landing-preview";
import { Navbar } from "@/components/shared/navbar";
import {
  AlertSticker,
  RotatingStamp,
  SmileySticker,
  SparkSticker,
  SyncSticker,
} from "@/components/shared/zine-stickers";

const MARQUEE_GREEN = [
  "70+ MENU LOKAL INDONESIA",
  "KALKULATOR BMR & TDEE",
  "KALORI OTOMATIS POTONG DOMPET",
  "JATAH AMAN HARIAN SETELAH TAGIHAN",
];

const MARQUEE_BLUE = [
  "KODE PAIRING 8 KARAKTER",
  "VALIDASI ORANG TUA HARIAN",
  "ALARM SOS LAYAR PENUH",
  "EKSPOR CSV REKAP BULANAN",
];

const STACKED_BUBBLES = [
  { text: "Isi jurnal tidur dan mood dalam sepuluh detik", tilt: "-rotate-1" },
  { text: "Rakit piring warteg tanpa menebak angka kalori", tilt: "rotate-1" },
  { text: "Sisihkan sewa kos dulu, lihat jatah aman harian", tilt: "-rotate-1" },
  { text: "Orang tua validasi jurnal dan kirim uang saku", tilt: "rotate-1" },
];

const DAILY_MOMENTS = [
  {
    time: "07:30",
    moment: "Pagi di kos",
    title: "Isi jurnal tidur dan mood",
    detail: "Geser jam tidur semalam dan pilih suasana hati. Skor stamina 0 sampai 100% langsung terhitung.",
    pill: "Stamina 88%",
  },
  {
    time: "12:15",
    moment: "Jam makan",
    title: "Catat menu lokal atau rakit piring",
    detail: "Kalori masuk ke target BMR/TDEE dan harga makanan langsung mengurangi saldo Dompet Kos.",
    pill: "-Rp 18.000",
  },
  {
    time: "20:00",
    moment: "Malam di rumah",
    title: "Validasi orang tua dan pantau tren",
    detail: "Dengan kode pairing 8 karakter, keluarga memvalidasi jurnal, menaikkan streak, atau mengirim kiriman.",
    pill: "Streak +1",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh flex flex-col">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[500] btn btn-secondary btn-sm"
        href="#main-content"
      >
        Langsung ke isi utama
      </a>

      <Navbar mode="public" />

      <main id="main-content" className="flex-1">
        {/* 1. Centered Zine Poster Hero flanked by tilted cutout/photo cards & rotating stamp */}
        <section className="container pt-6 sm:pt-10 pb-14 sm:pb-20">
          <div className="max-w-3xl mx-auto text-center relative kos-rise">
            <div className="inline-block mb-3">
              <span
                className="jw-sticker-tag -rotate-3 border-2 border-[#252122] shadow-[3px_3px_0_#252122]"
                style={{ backgroundColor: "var(--pop-sky)" }}
              >
                Untuk mahasiswa rantau dan orang tua
              </span>
            </div>

            <h1 className="font-display text-kos-text mx-auto max-w-[16ch]">
              Tidur teratur, dompet aman, orang tua tenang.
            </h1>

            <p className="lead text-[var(--color-ink-2)] max-w-[44ch] mx-auto mt-4">
              Satu jurnal harian anak kos untuk mencatat tidur, kalori makanan lokal, dan jatah uang saku yang tersambung langsung ke rumah.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-6">
              <Link href="/login" className="btn btn-primary btn-lg">
                Mulai portal mahasiswa
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </Link>
              <Link href="/monitor" className="btn btn-secondary btn-lg">
                <ShieldCheck className="w-4 h-4" strokeWidth={2} />
                Buka portal orang tua
              </Link>
            </div>
          </div>

          {/* Flanking bespoke visual cards with offset pop-color rectangles & zine stickers */}
          <div className="grid md:grid-cols-12 gap-8 lg:gap-10 items-center mt-10 sm:mt-12 px-2 sm:px-4">
            {/* Left tilted photo card backed by offset pink card */}
            <div className="md:col-span-5 relative max-w-sm mx-auto w-full">
              <div
                className="absolute inset-0 translate-x-3 translate-y-3 rounded-[20px] border-2 border-[#252122] -rotate-2"
                style={{ backgroundColor: "var(--pop-pink)" }}
                aria-hidden="true"
              />
              <figure className="relative jw-photo-frame -rotate-2 aspect-[4/5]">
                <img
                  src="/assets/kos-desk.jpg"
                  alt="Meja belajar anak kos dengan semangkuk nasi ayam, buku catatan harian, dan ponsel"
                  width={900}
                  height={1200}
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </figure>
              <SmileySticker className="absolute -bottom-5 -right-3 rotate-6 z-10" />
            </div>

            {/* Center Stamp + Quick pairing stub */}
            <div className="md:col-span-2 flex flex-col items-center justify-center gap-4 py-2">
              <RotatingStamp variant="orange" />
              <span className="kos-ticket text-xs">
                <span className="kos-ticket-label px-2.5 py-1.5">Pairing</span>
                <span className="kos-ticket-code px-2.5 py-1.5">8 Karakter</span>
              </span>
            </div>

            {/* Right tilted family illustration card backed by offset mint green card */}
            <div className="md:col-span-5 relative max-w-sm mx-auto w-full">
              <div
                className="absolute inset-0 -translate-x-3 translate-y-3 rounded-[20px] border-2 border-[#252122] rotate-2"
                style={{ backgroundColor: "var(--pop-mint)" }}
                aria-hidden="true"
              />
              <figure className="relative jw-photo-frame rotate-2 aspect-[4/5]">
                <img
                  src="/assets/parent-care.jpg"
                  alt="Orang tua tersenyum tenang di meja makan sambil memantau kabar anak lewat ponsel"
                  width={900}
                  height={1200}
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </figure>
              <AlertSticker className="absolute -top-5 -left-3 -rotate-6 z-10" />
            </div>
          </div>
        </section>

        {/* 2. Crossed Double Marquee Ribbons (Mint Green + Sky Blue) */}
        <section className="py-8 overflow-x-clip select-none" aria-label="Ringkasan kemampuan utama">
          <div className="jw-marquee-wrap -rotate-[1.4deg] border-y-2 border-[#252122] bg-[#25d572] text-[#252122] py-3">
            <div className="jw-marquee-track font-display text-xl tracking-[0.04em] uppercase">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center gap-8 pr-8">
                  {MARQUEE_GREEN.map((item) => (
                    <span key={`${dup}-${item}`} className="inline-flex items-center gap-8 whitespace-nowrap">
                      <span>{item}</span>
                      <span aria-hidden="true">•</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="jw-marquee-wrap rotate-[1.4deg] -mt-2 border-y-2 border-[#252122] bg-[#91ceef] text-[#252122] py-3">
            <div className="jw-marquee-track font-display text-xl tracking-[0.04em] uppercase">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center gap-8 pr-8">
                  {MARQUEE_BLUE.map((item) => (
                    <span key={`${dup}-${item}`} className="inline-flex items-center gap-8 whitespace-nowrap">
                      <span>{item}</span>
                      <span aria-hidden="true">•</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Mascot Cutout Split + Live Interactive Dark Portal Preview */}
        <section className="container py-[var(--section-gap-s)] grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div className="relative inline-block">
              <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-full border-2 border-[#252122] shadow-[5px_5px_0_#252122] overflow-hidden bg-[#eee9e4]">
                <img
                  src="/assets/student-mascot.jpg"
                  alt="Potret mahasiswa KosCare di kamar kos dengan pencahayaan pagi"
                  width={600}
                  height={600}
                  className="w-full h-full object-cover object-center"
                />
              </div>
              <SyncSticker className="absolute -bottom-2 -right-3 rotate-6" />
            </div>

            <h2 className="font-display text-kos-text">
              Satu jurnal anak, dua layar yang sinkron.
            </h2>

            <p className="lead text-[var(--color-ink-2)]">
              Mahasiswa tidak perlu mengisi banyak aplikasi, dan keluarga di rumah tetap mendapat gambaran jujur tanpa harus menelepon setiap malam.
            </p>

            <ul className="space-y-2.5 text-sm font-semibold text-kos-text pt-1">
              <li className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#25d572] border-2 border-[#252122] inline-flex items-center justify-center flex-shrink-0">
                  <Check className="w-3.5 h-3.5 text-[#252122]" strokeWidth={2.5} />
                </span>
                Catatan siklus mahasiswi tetap tersimpan privat
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-[#f1e044] border-2 border-[#252122] inline-flex items-center justify-center flex-shrink-0">
                  <Check className="w-3.5 h-3.5 text-[#252122]" strokeWidth={2.5} />
                </span>
                Pembaruan real-time lewat SSE begitu jurnal disimpan
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7">
            <LandingPreview />
          </div>
        </section>

        {/* 4. Sand Container with Staggered Headline, Stacked Taupe Bubbles & 4 Pop Capability Cards */}
        <section className="jw-sand-well mx-2 sm:mx-6 px-4 sm:px-8 py-[var(--section-gap-s)] border-2 border-[var(--color-rule-strong)]">
          <div className="container">
            <div className="max-w-5xl mx-auto mb-12">
              <div className="relative">
                <h2 className="font-display text-kos-text text-left leading-[0.98]">
                  Kebiasaan sehat di kos,
                </h2>
                <div className="flex items-center justify-end gap-4 mt-2">
                  <SparkSticker className="-rotate-6 hidden sm:block flex-shrink-0" />
                  <p className="font-display text-[clamp(2.25rem,4vw+0.5rem,4.25rem)] uppercase leading-[0.98] text-kos-text text-right">
                    terbukti tanpa drama.
                  </p>
                </div>
              </div>

              {/* Stacked Warm-Taupe Help Pills */}
              <div className="flex flex-col items-center gap-3 mt-10">
                {STACKED_BUBBLES.map((b) => (
                  <div
                    key={b.text}
                    className={`px-6 py-3 rounded-full bg-[var(--color-paper-3)] text-[#252122] border-2 border-[#252122] shadow-[3px_3px_0_#252122] font-semibold text-sm sm:text-base text-center ${b.tilt}`}
                  >
                    {b.text}
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Tilted High-Contrast Pop Cards */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
              <article
                className="p-6 rounded-[20px] border-2 border-[#252122] shadow-[4px_4px_0_#252122] -rotate-1 flex flex-col justify-between gap-6 text-[#fafafa]"
                style={{ backgroundColor: "var(--pop-orange)" }}
              >
                <div className="flex items-center justify-between">
                  <Utensils className="w-6 h-6" strokeWidth={2} />
                  <span className="px-2.5 py-0.5 rounded-full bg-[#252122] text-[#fafafa] font-ui text-xs font-semibold uppercase">
                    Atomik DB
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-2xl mb-2">
                    Makan &amp; Dompet Sinkron
                  </h3>
                  <p className="text-sm font-semibold opacity-95">
                    Pilih dari 70 menu lokal atau rakit piring. Hapus catatan makan, saldo dompet ikut kembali.
                  </p>
                </div>
              </article>

              <article
                className="p-6 rounded-[20px] border-2 border-[#252122] shadow-[4px_4px_0_#252122] rotate-1 flex flex-col justify-between gap-6 text-[#252122]"
                style={{ backgroundColor: "var(--pop-yellow)" }}
              >
                <div className="flex items-center justify-between">
                  <Wallet className="w-6 h-6" strokeWidth={2} />
                  <span className="px-2.5 py-0.5 rounded-full bg-[#252122] text-[#f1e044] font-ui text-xs font-semibold uppercase">
                    Ekspor CSV
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-2xl mb-2">
                    Jatah Aman Harian
                  </h3>
                  <p className="text-sm font-semibold">
                    Sisihkan sewa kos dan tagihan bulanan terlebih dulu supaya uang jajan tidak habis di tengah bulan.
                  </p>
                </div>
              </article>

              <article
                className="p-6 rounded-[20px] border-2 border-[#252122] shadow-[4px_4px_0_#252122] -rotate-1 flex flex-col justify-between gap-6 text-[#252122]"
                style={{ backgroundColor: "var(--pop-sky)" }}
              >
                <div className="flex items-center justify-between">
                  <Flame className="w-6 h-6" strokeWidth={2} />
                  <span className="px-2.5 py-0.5 rounded-full bg-[#252122] text-[#91ceef] font-ui text-xs font-semibold uppercase">
                    Level 1–3
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-2xl mb-2">
                    Stamina &amp; Streak
                  </h3>
                  <p className="text-sm font-semibold">
                    Skor stamina 0 sampai 100% dihitung dari tidur dan mood, naik level dari Pemula Sehat ke Master Kos.
                  </p>
                </div>
              </article>

              <article
                className="p-6 rounded-[20px] border-2 border-[#252122] shadow-[4px_4px_0_#252122] rotate-1 flex flex-col justify-between gap-6 text-[#252122]"
                style={{ backgroundColor: "var(--pop-mint)" }}
              >
                <div className="flex items-center justify-between">
                  <BellRing className="w-6 h-6" strokeWidth={2} />
                  <span className="px-2.5 py-0.5 rounded-full bg-[#252122] text-[#25d572] font-ui text-xs font-semibold uppercase">
                    Layar penuh
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-2xl mb-2">
                    Alarm SOS &amp; Obrolan
                  </h3>
                  <p className="text-sm font-semibold">
                    Satu tombol darurat memunculkan peringatan penuh di perangkat orang tua beserta nomor kontak darurat.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 5. 2-Column Sticky Left Intro + Dark Rounded Daily Moment Cards (#252122) */}
        <section className="container py-[var(--section-gap)] grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-5">
            <span
              className="jw-sticker-tag -rotate-2 border-2 border-[#252122] shadow-[2px_2px_0_#252122]"
              style={{ backgroundColor: "var(--pop-yellow)" }}
            >
              Ritme 24 jam
            </span>
            <h2 className="font-display text-kos-text">
              Dari bangun kos sampai validasi orang tua.
            </h2>
            <p className="lead text-[var(--color-ink-2)]">
              Dirancang ringkas agar mudah diisi tiap hari tanpa terasa seperti mengisi formulir yang melelahkan.
            </p>
            <div className="pt-2">
              <Link href="/guide" className="btn btn-secondary">
                Pelajari 6 langkah lengkap
                <ArrowRight className="w-4 h-4" strokeWidth={2} />
              </Link>
            </div>
          </div>

          <ol className="lg:col-span-7 space-y-5">
            {DAILY_MOMENTS.map((m) => (
              <li
                key={m.time}
                className="jw-dark-block p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
              >
                <div className="space-y-2 max-w-lg">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-[#f1e044] text-[#252122] dose-register-label text-sm font-medium">
                      {m.time}
                    </span>
                    <span className="font-ui text-xs font-semibold uppercase tracking-[0.04em] text-[#91ceef]">
                      {m.moment}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl text-[#fafafa]">
                    {m.title}
                  </h3>
                  <p className="text-sm text-[#d4cfcd] leading-relaxed">
                    {m.detail}
                  </p>
                </div>

                <span className="px-4 py-2 rounded-full bg-[#332e2f] border border-white/20 text-[#25d572] dose-register-label text-xs font-medium self-start sm:self-center flex-shrink-0">
                  {m.pill}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* 6. Closing Split CTA with Rotating Yellow Stamp */}
        <section className="container pb-[var(--section-gap-s)]">
          <div className="p-8 sm:p-12 rounded-[28px] border-2 border-[var(--color-rule-strong)] bg-[var(--color-surface)] shadow-[var(--shadow-lift)] grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <h2 className="font-display text-kos-text">
                Jangan tunggu ditelepon dulu baru memberi kabar.
              </h2>
              <p className="lead text-[var(--color-ink-2)]">
                Buat akun mahasiswa dalam satu menit atau masukkan kode pairing delapan karakter di portal orang tua.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/login" className="btn btn-primary btn-lg">
                  Buat akun mahasiswa
                  <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
                </Link>
                <Link href="/monitor" className="btn btn-mint btn-lg">
                  Masuk kode orang tua
                </Link>
              </div>
            </div>
            <div className="lg:col-span-4 flex justify-center lg:justify-end">
              <RotatingStamp variant="yellow" label="SIAP PAKAI • GRATIS ANAK KOS • " />
            </div>
          </div>
        </section>
      </main>

      {/* Dark Rounded-Top Footer with Giant Wordmark */}
      <footer className="bg-[#252122] text-[#f4f0ec] rounded-t-[40px] sm:rounded-t-[56px] border-t-2 border-[#252122] pt-14 pb-8 overflow-hidden">
        <div className="container">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-10 border-b border-white/15">
            <div>
              <div className="font-display text-3xl uppercase tracking-[0.03em] text-[#fafafa]">
                KosCare
              </div>
              <p className="text-sm text-[#b9b9b7] mt-1">
                Catatan kesehatan harian dan dompet anak kos bersama keluarga.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 font-ui text-sm font-semibold uppercase tracking-[0.03em]">
              <Link href="/guide" className="hover:text-[#f1e044] transition-colors">
                Panduan
              </Link>
              <Link href="/login" className="hover:text-[#f1e044] transition-colors">
                Mahasiswa
              </Link>
              <Link href="/monitor" className="hover:text-[#f1e044] transition-colors">
                Orang tua
              </Link>
            </div>
          </div>

          <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="font-display text-[56px] sm:text-[96px] lg:text-[132px] leading-[0.88] uppercase tracking-[0.01em] text-[#f4f0ec] select-none">
              SEHAT DI KOS
            </div>
            <div className="w-24 h-24 rounded-full border-2 border-[#f4f0ec] overflow-hidden bg-[#eee9e4] flex-shrink-0 shadow-[4px_4px_0_#f1e044]">
              <img
                src="/assets/student-mascot.jpg"
                alt=""
                width={200}
                height={200}
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
