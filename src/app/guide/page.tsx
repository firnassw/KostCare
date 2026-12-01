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
  },
  {
    title: "Nutrisi dan dompet",
    desc: "Pilih menu dari 60+ makanan lokal. Kalori dihitung otomatis dan harganya memotong saldo Dompet Kos.",
    bullets: [
      "Kalkulator BMR dan TDEE",
      "Hapus makanan, pengeluarannya ikut batal",
      "Porsi dan target kalori harian",
    ],
    icon: Utensils,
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
  },
];

export default function GuidePage() {
  const [index, setIndex] = useState(0);
  const current = STEPS[index];
  const Icon = current.icon;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar mode="public" />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 grid lg:grid-cols-[280px_1fr] gap-10 lg:gap-16 items-start">
        <div>
          <h1 className="text-[32px] leading-tight font-medium mb-2">Panduan</h1>
          <p className="text-sm text-[var(--c-text-2)] mb-8">
            Enam hal yang perlu kamu tahu sebelum mulai
          </p>
          <ol className="space-y-0.5">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`w-full h-9 px-3 rounded-lg flex items-center gap-3 text-sm text-left transition-colors ${
                    i === index
                      ? "bg-[var(--c-raised)] text-[var(--c-text)] shadow-[inset_0_0_0_1px_var(--c-border)]"
                      : "text-[var(--c-text-2)] hover:text-[var(--c-text)]"
                  }`}
                >
                  <span className="font-mono text-xs text-[var(--c-muted)] tabular-nums w-5">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="kos-card p-6 sm:p-10" key={index}>
          <div className="kos-rise">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-lg bg-[var(--c-raised)] border border-[var(--c-border)] flex items-center justify-center">
                <Icon className="w-[18px] h-[18px] text-[var(--c-text-2)]" strokeWidth={1.5} />
              </div>
              <span className="font-mono text-xs text-[var(--c-muted)] tabular-nums">
                Langkah {index + 1} dari {STEPS.length}
              </span>
            </div>
            <h2 className="text-[28px] leading-tight font-medium mb-3">
              {current.title}
            </h2>
            <p className="text-base leading-[1.6] text-[var(--c-text-2)] mb-6 max-w-[36rem]">
              {current.desc}
            </p>
            <ul className="space-y-3">
              {current.bullets.map((b) => (
                <li key={b} className="flex items-center gap-3 text-sm">
                  <Check className="w-4 h-4 text-teal flex-shrink-0" strokeWidth={2} />
                  {b}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between mt-10 pt-6 border-t border-[var(--c-border)]">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="btn btn-ghost btn-sm"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              Sebelumnya
            </button>

            {index === STEPS.length - 1 ? (
              <Link href="/login" className="btn btn-primary btn-sm">
                Mulai sekarang
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setIndex((i) => Math.min(STEPS.length - 1, i + 1))}
                className="btn btn-secondary btn-sm"
              >
                Berikutnya
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
