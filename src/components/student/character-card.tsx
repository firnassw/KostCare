"use client";

import React, { useState } from "react";
import { Calendar, Check, Copy, Crown, Flame, Flower2, Shield, Sprout } from "lucide-react";
import type { StudentBootstrapData } from "./types";

interface StudentHeaderProps {
  user: StudentBootstrapData["user"];
  cyclePrediction: StudentBootstrapData["cyclePrediction"];
  onLogCycle: () => Promise<void>;
  onOpenCycleModal: () => void;
  onOpenCareRequest: () => void;
  openRequestsCount: number;
}

export function StudentHeader({
  user,
  cyclePrediction,
  onLogCycle,
  onOpenCycleModal,
  onOpenCareRequest,
  openRequestsCount,
}: StudentHeaderProps) {
  const [copied, setCopied] = useState(false);

  const today = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const copyCode = async () => {
    await navigator.clipboard.writeText(user.pairingCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const cycleLoggedToday = Boolean(
    cyclePrediction && cyclePrediction.hasData && cyclePrediction.loggedToday
  );

  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[var(--color-rule)]">
      <div>
        <p className="text-sm font-medium text-teal mb-1">Halo, {user.nama}</p>
        <h1 className="font-display text-[30px] sm:text-[38px] leading-[1.06] font-bold tracking-[-0.02em] text-kos-text">
          {today}
        </h1>
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <span className="tag tag-warn">
            <Flame className="w-3.5 h-3.5" strokeWidth={2} />
            <span className="dose-register-label">{user.currentStreak}</span>
            <span>hari beruntun</span>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenCareRequest}
          className="btn btn-secondary btn-sm"
        >
          Kabar / Minta kiriman
          {openRequestsCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--color-warn-soft)] text-amber-warm text-xs dose-register-label font-medium">
              {openRequestsCount}
            </span>
          )}
        </button>

        {user.gender === "P" && (
          <>
            <button
              type="button"
              disabled={cycleLoggedToday}
              onClick={onLogCycle}
              className="btn btn-secondary btn-sm"
            >
              <Flower2 className="w-4 h-4 text-[var(--color-muted)]" strokeWidth={1.75} />
              {cycleLoggedToday ? "Siklus tercatat" : "Catat siklus"}
            </button>
            <button
              type="button"
              onClick={onOpenCycleModal}
              className="btn btn-ghost btn-sm"
            >
              <Calendar className="w-4 h-4" strokeWidth={1.75} />
              Prediksi
            </button>
          </>
        )}

        <button
          type="button"
          onClick={copyCode}
          title="Salin kode pairing untuk orang tua"
          className="kos-ticket h-10 hover:border-teal transition-colors"
        >
          <span className="kos-ticket-label">Kode orang tua</span>
          <span className="kos-ticket-code">
            {user.pairingCode}
            {copied ? (
              <Check className="w-3.5 h-3.5 text-teal" strokeWidth={2.2} />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[var(--color-muted)]" strokeWidth={1.75} />
            )}
          </span>
        </button>
      </div>
    </div>
  );
}

interface StaminaCardProps {
  streak: number;
  stamina: number;
  hasLog: boolean;
}

const LEVELS = [
  { min: 0, name: "Pemula Sehat", Icon: Sprout },
  { min: 7, name: "Pejuang Konsisten", Icon: Shield },
  { min: 30, name: "Master Kos", Icon: Crown },
];

export function StaminaCard({ streak, stamina, hasLog }: StaminaCardProps) {
  const levelIdx = streak >= 30 ? 2 : streak >= 7 ? 1 : 0;
  const level = LEVELS[levelIdx];
  const next = LEVELS[levelIdx + 1];
  const LevelIcon = level.Icon;

  const clamped = hasLog ? Math.max(0, Math.min(100, stamina)) : 0;
  const radius = 78;
  const arcLen = Math.PI * radius;
  const dashOffset = arcLen - (clamped / 100) * arcLen;

  return (
    <div className="jw-dark-block p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <span className="font-display text-xl tracking-[0.02em] text-[#fafafa]">Stamina hari ini</span>
        <span className="px-2.5 py-0.5 rounded-full bg-[#332e2f] border border-white/15 text-xs text-[#d4cfcd]">
          <span className="dose-register-label">0</span>–<span className="dose-register-label">100%</span>
        </span>
      </div>

      {/* Semicircular arc gauge */}
      <div className="relative flex flex-col items-center justify-center my-4">
        <svg
          viewBox="0 0 200 118"
          className="w-52 h-auto overflow-visible"
          role="img"
          aria-label={`Stamina ${hasLog ? stamina : 0} persen`}
        >
          <path
            d="M 22 102 A 78 78 0 0 1 178 102"
            fill="none"
            stroke="rgba(250, 250, 250, 0.14)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M 22 102 A 78 78 0 0 1 178 102"
            fill="none"
            stroke={!hasLog ? "#706a6b" : stamina >= 70 ? "#25d572" : stamina >= 40 ? "#f1e044" : "#fc5702"}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            strokeDashoffset={dashOffset}
            style={{ transition: "stroke-dashoffset 600ms var(--ease-out)" }}
          />
        </svg>

        <div className="absolute bottom-2 text-center">
          {hasLog ? (
            <div className="font-display text-[46px] leading-none text-[#fafafa]">
              {stamina}
              <span className="text-xl text-[#b9b9b7] ml-0.5">%</span>
            </div>
          ) : (
            <div className="font-display text-[40px] leading-none text-[#b9b9b7]">
              0%
            </div>
          )}
          <div className="text-xs font-semibold text-[#d4cfcd] mt-1">
            {hasLog
              ? stamina >= 70
                ? "Kondisi bugar"
                : stamina >= 40
                ? "Cukup terjaga"
                : "Butuh istirahat"
              : "Belum isi jurnal"}
          </div>
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-white/15 flex items-center gap-3">
        <span className="w-10 h-10 rounded-full bg-[#f1e044] text-[#252122] border-2 border-[#252122] flex items-center justify-center flex-shrink-0">
          <LevelIcon className="w-5 h-5" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-[#fafafa]">
            Level {levelIdx + 1}: {level.name}
          </div>
          <div className="text-xs text-[#b9b9b7]">
            {next
              ? `${next.min - streak} hari lagi ke ${next.name}`
              : "Level tertinggi tercapai"}
          </div>
        </div>
      </div>
    </div>
  );
}
