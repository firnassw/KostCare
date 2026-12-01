"use client";

import React, { useState } from "react";
import { Calendar, Check, Copy, Crown, Flame, Flower2, Shield, Sprout } from "lucide-react";
import type { StudentBootstrapData } from "./types";

/* ---------- Page header: date as title, name, streak and the pairing ticket ---------- */

interface StudentHeaderProps {
  user: StudentBootstrapData["user"];
  cyclePrediction: StudentBootstrapData["cyclePrediction"];
  onLogCycle: () => Promise<void>;
  onOpenCycleModal: () => void;
}

export function StudentHeader({
  user,
  cyclePrediction,
  onLogCycle,
  onOpenCycleModal,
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
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
      <div>
        <div className="text-sm text-[var(--c-text-2)] mb-1">{user.nama}</div>
        <h1 className="text-[28px] sm:text-[32px] leading-tight font-medium">{today}</h1>
        <div className="flex items-center gap-2 mt-2 text-sm text-[var(--c-text-2)]">
          <Flame className="w-4 h-4 text-[var(--c-muted)]" strokeWidth={1.5} />
          <span className="font-mono tabular-nums text-[var(--c-text)]">
            {user.currentStreak}
          </span>
          hari beruntun
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {user.gender === "P" && (
          <>
            <button
              type="button"
              disabled={cycleLoggedToday}
              onClick={onLogCycle}
              className="btn btn-secondary btn-sm"
            >
              <Flower2 className="w-4 h-4 text-[var(--c-muted)]" strokeWidth={1.5} />
              {cycleLoggedToday ? "Siklus tercatat" : "Catat siklus"}
            </button>
            <button
              type="button"
              onClick={onOpenCycleModal}
              className="btn btn-ghost btn-sm"
            >
              <Calendar className="w-4 h-4" strokeWidth={1.5} />
              Prediksi
            </button>
          </>
        )}

        <button
          type="button"
          onClick={copyCode}
          title="Salin kode pairing untuk orang tua"
          className="kos-ticket h-8 hover:border-[var(--c-border-strong)] transition-colors"
        >
          <span className="kos-ticket-label">Kode orang tua</span>
          <span className="kos-ticket-code">
            {user.pairingCode}
            {copied ? (
              <Check className="w-3.5 h-3.5 text-teal" strokeWidth={2} />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[var(--c-muted)]" strokeWidth={1.5} />
            )}
          </span>
        </button>
      </div>
    </div>
  );
}

/* ---------- Stamina: the one figure that matters today ---------- */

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

  const barColor =
    stamina >= 70 ? "bg-teal" : stamina >= 40 ? "bg-kos-warn" : "bg-kos-danger";

  return (
    <div className="kos-card p-6 flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <span className="text-[15px] font-medium">Stamina</span>
        <span className="kos-meta">Maks 100%</span>
      </div>

      {hasLog ? (
        <div className="font-mono text-[48px] leading-none font-medium tabular-nums mb-4">
          {stamina}
          <span className="text-2xl text-[var(--c-muted)]">%</span>
        </div>
      ) : (
        <div className="mb-4">
          <div className="font-mono text-[48px] leading-none text-[var(--c-muted)] mb-2">—</div>
          <p className="text-[13px] text-[var(--c-text-2)]">
            Isi jurnal hari ini untuk menghitung stamina
          </p>
        </div>
      )}

      <div className="kos-bar mb-6">
        <div
          className={`w-full origin-left ${barColor}`}
          style={{ transform: `scaleX(${hasLog ? stamina / 100 : 0})` }}
        />
      </div>

      <div className="mt-auto pt-5 border-t border-[var(--c-border)] flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[var(--c-raised)] border border-[var(--c-border)] flex items-center justify-center flex-shrink-0">
          <LevelIcon className="w-4 h-4 text-[var(--c-text-2)]" strokeWidth={1.5} />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-medium">
            Level {levelIdx + 1} · {level.name}
          </div>
          <div className="kos-meta">
            {next
              ? `${next.min - streak} hari lagi ke ${next.name}`
              : "Level tertinggi"}
          </div>
        </div>
      </div>
    </div>
  );
}
