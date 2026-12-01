"use client";

import React, { useEffect, useState } from "react";
import { Frown, Laugh, Loader2, Meh, Smile } from "lucide-react";
import type { MoodType } from "@/lib/health";
import type { StudentBootstrapData } from "./types";

interface DailyJournalProps {
  journal: StudentBootstrapData["journal"];
  onSaved: () => Promise<void>;
}

const MOODS: Array<{ value: MoodType; label: string; Icon: typeof Laugh }> = [
  { value: "excellent", label: "Sangat baik", Icon: Laugh },
  { value: "good", label: "Biasa saja", Icon: Smile },
  { value: "tired", label: "Agak capek", Icon: Meh },
  { value: "stressed", label: "Stres", Icon: Frown },
];

export function DailyJournal({ journal, onSaved }: DailyJournalProps) {
  const [sleepHours, setSleepHours] = useState(journal.sleepHours);
  const [mood, setMood] = useState<MoodType>(journal.mood);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    setSleepHours(journal.sleepHours);
    setMood(journal.mood);
  }, [journal.sleepHours, journal.mood]);

  const sleepNote =
    sleepHours >= 7
      ? { text: "Istirahat ideal", cls: "text-teal" }
      : sleepHours >= 5
      ? { text: "Kurang sedikit", cls: "text-amber-warm" }
      : { text: "Kurang tidur", cls: "text-kos-danger" };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback("");
    try {
      const res = await fetch("/api/student/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sleepHours, mood }),
      });
      if (res.ok) {
        setFeedback("Jurnal tersimpan. Streak bertambah setelah orang tua memvalidasi.");
        await onSaved();
      } else {
        setFeedback("Jurnal gagal disimpan, coba lagi.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="section-jurnal" className="kos-card h-full flex flex-col">
      <div className="kos-card-head">
        <span className="font-display text-base font-bold text-kos-text">Jurnal hari ini</span>
        {journal.isValidated ? (
          <span className="tag tag-ok">Divalidasi orang tua</span>
        ) : journal.hasLog ? (
          <span className="tag tag-warn">Menunggu validasi</span>
        ) : (
          <span className="tag tag-danger">Belum diisi</span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-6 flex-1 flex flex-col gap-6">
        <div className="pb-5 border-b border-[var(--color-rule)]">
          <div className="flex items-end justify-between mb-3">
            <div>
              <label htmlFor="sleep" className="kos-label mb-0.5">
                Tidur semalam
              </label>
              <span className="text-xs text-[var(--color-muted)]">Target sehat: 7 sampai 9 jam</span>
            </div>
            <div className="text-right">
              <span className="font-display text-3xl font-bold tabular-nums text-kos-text">
                {sleepHours}
              </span>
              <span className="text-sm text-[var(--color-ink-2)] ml-1">jam</span>
              <div className={`text-xs font-medium ${sleepNote.cls}`}>
                {sleepNote.text}
              </div>
            </div>
          </div>

          <input
            id="sleep"
            type="range"
            min={1}
            max={12}
            step={1}
            value={sleepHours}
            onChange={(e) => setSleepHours(Number(e.target.value))}
            className="w-full kos-range"
          />

          <div className="flex justify-between dose-register-label text-xs text-[var(--color-muted)] mt-2">
            <span>1j</span>
            <span>4j</span>
            <span className="text-teal font-medium">7j</span>
            <span className="text-teal font-medium">9j</span>
            <span>12j</span>
          </div>
        </div>

        <div>
          <span className="kos-label" id="mood-label">Mood hari ini</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" role="group" aria-labelledby="mood-label">
            {MOODS.map(({ value, label, Icon }) => {
              const active = mood === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setMood(value)}
                  className={`min-h-[76px] rounded-[10px] border flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-kos-text font-semibold"
                      : "bg-[var(--color-paper-2)] border-[var(--color-rule)] text-[var(--color-ink-2)] hover:border-[var(--color-rule-strong)] hover:text-kos-text"
                  }`}
                >
                  <Icon className="w-5 h-5 text-teal" strokeWidth={1.75} />
                  <span className="text-xs font-medium">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {feedback && (
          <p className="text-sm text-teal font-medium">{feedback}</p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary w-full mt-auto"
        >
          {saving && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
          {journal.hasLog ? "Perbarui jurnal" : "Simpan jurnal"}
        </button>
      </form>
    </div>
  );
}
