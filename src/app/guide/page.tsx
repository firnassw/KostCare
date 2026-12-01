"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bed,
  Check,
  Flame,
  MessageCircle,
  ShieldCheck,
  Utensils,
  Wallet,
} from "lucide-react";
import { Navbar } from "@/components/shared/navbar";

const STEPS = [
  {
    title: "Tidur dan stamina",
    desc: "Isi jam tidur dan mood setiap hari. Lama istirahat menentukan stamina karaktermu di dashboard.",
    bullets: [
      "Skor stamina otomatis, 0 sampai 100%",
      "Mood harian ikut tercatat",
      "Grafik kesehatan 7 hari untuk orang tua",
    ],
    icon: Bed,
    accent: "#25d572",
  },
  {
    title: "Nutrisi dan dompet",
    desc: "Pilih menu dari 70+ makanan lokal atau rakit piring. Kalori dihitung otomatis dan harganya memotong saldo Dompet Kos.",
    bullets: [
      "Kalkulator BMR dan TDEE",
      "Hapus makanan, pengeluarannya ikut batal",
      "Porsi dan target kalori harian",
    ],
    icon: Utensils,
    accent: "#f1e044",
  },
  {
    title: "Pemantauan orang tua",
    desc: "Bagikan kode pairing 8 karakter ke orang tua supaya mereka bisa melihat kondisimu secara langsung.",
    bullets: [
      "Status hijau, kuning, atau merah",
      "Rapor bulanan, termasuk rata-rata kalori",
      "Catatan siklus mahasiswi tetap privat",
    ],
    icon: ShieldCheck,
    accent: "#91ceef",
  },
  {
    title: "Streak dan validasi",
    desc: "Isi jurnal setiap hari, tunggu orang tua memvalidasi dengan pesan semangat, dan levelmu naik.",
    bullets: [
      "Level 1 Pemula Sehat sampai Level 3 Master Kos",
      "Pesan orang tua langsung masuk",
      "Kebiasaan sehat yang konsisten",
    ],
    icon: Flame,
    accent: "#fc5702",
  },
  {
    title: "Dompet kos",
    desc: "Catat pemasukan dan pengeluaran, lihat tren 7 hari, dan ekspor laporan bulanan ke CSV.",
    bullets: [
      "Saldo per bulan dan tahun",
      "Grafik pengeluaran 7 hari",
      "Unduh laporan .csv kapan saja",
    ],
    icon: Wallet,
    accent: "#f380e7",
  },
  {
    title: "Obrolan dan SOS",
    desc: "Kirim pesan ke orang tua, atau tekan SOS untuk peringatan layar penuh di portal mereka.",
    bullets: [
      "Obrolan keluarga langsung",
      "Tombol SOS sekali tekan",
      "Bisa dipasang sebagai aplikasi di HP",
    ],
    icon: MessageCircle,
    accent: "#25d572",
  },
];

export default function GuidePage() {
  const [index, setIndex] = useState(0);
  const current = STEPS[index];
  const Icon = current.icon;

  return (
    <div className="min-h-dvh flex flex-col">
      <Navbar mode="public" />

      <main className="flex-1 container py-10 sm:py-16 grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-4 space-y-6">
          <div>
            <h1 className="font-display text-5xl text-kos-text mb-2">
              Panduan
            </h1>
            <p className="text-base font-medium text-[var(--color-ink-2)]">
              Enam hal yang perlu kamu tahu sebelum mulai
            </p>
          </div>

          <ol className="space-y-2">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  aria-current={i === index ? "step" : undefined}
                  onClick={() => setIndex(i)}
                  className={`w-full min-h-[48px] px-4 py-2 rounded-full border-2 flex items-center gap-3 text-sm font-semibold text-left transition-transform cursor-pointer ${
                    i === index
                      ? "bg-[#f1e044] text-[#252122] border-[#252122] shadow-[3px_3px_0_#252122]"
                      : "bg-[var(--color-surface)] text-kos-text border-[var(--color-rule-strong)] hover:-translate-y-0.5"
                  }`}
                >
                  <span className="dose-register-label text-xs w-6 flex-shrink-0">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{s.title}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <section className="lg:col-span-8 jw-dark-block p-6 sm:p-10 kos-rise" key={index}>
          <div className="flex items-start justify-between gap-4 mb-6">
            <h2 className="font-display text-3xl sm:text-4xl text-[#fafafa] inline-flex items-center gap-3">
              <span
                className="w-11 h-11 rounded-full border-2 border-[#252122] inline-flex items-center justify-center flex-shrink-0 text-[#252122]"
                style={{ backgroundColor: current.accent }}
              >
                <Icon className="w-5 h-5" strokeWidth={2.2} />
              </span>
              <span>{current.title}</span>
            </h2>
            <span
              className="jw-sticker-tag -rotate-2 flex-shrink-0"
              style={{ backgroundColor: current.accent }}
            >
              Tahap {index + 1}/{STEPS.length}
            </span>
          </div>

          <p className="text-base leading-[1.6] text-[#d4cfcd] mb-6 max-w-[54ch]">
            {current.desc}
          </p>

          <ul className="space-y-3 pt-5 border-t border-white/15">
            {current.bullets.map((b) => (
              <li key={b} className="flex items-center gap-3 text-sm text-[#fafafa]">
                <span className="w-5 h-5 rounded-full bg-[#25d572] text-[#252122] inline-flex items-center justify-center flex-shrink-0">
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                </span>
                {b}
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/15">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="btn btn-secondary btn-sm"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2} />
              Sebelumnya
            </button>

            {index === STEPS.length - 1 ? (
              <Link href="/login" className="btn btn-primary btn-sm">
                Mulai sekarang
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(STEPS.length - 1, i + 1))}
                className="btn btn-primary btn-sm"
              >
                Berikutnya
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
