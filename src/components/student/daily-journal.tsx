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
      ? { text: "Cukup", cls: "text-teal" }
      : sleepHours >= 5
      ? { text: "Kurang sedikit", cls: "text-kos-warn" }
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
        setFeedback("Jurnal tersimpan. Streak bertambah setelah orang tua memvalidasi");
        await onSaved();
      } else {
        setFeedback("Jurnal gagal disimpan, coba lagi");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="kos-card h-full flex flex-col">
      <div className="kos-card-head">
        <span className="kos-card-title">Jurnal hari ini</span>
        {journal.isValidated ? (
          <span className="tag tag-ok">Divalidasi orang tua</span>
        ) : journal.hasLog ? (
          <span className="tag tag-warn">Menunggu validasi</span>
        ) : (
          <span className="tag tag-danger">Belum diisi</span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-6 flex-1 flex flex-col gap-6">
        <div>
          <div className="flex items-end justify-between mb-3">
            <label htmlFor="sleep" className="kos-label mb-0">
              Tidur semalam
            </label>
            <div className="text-right">
              <span className="font-mono text-2xl font-medium tabular-nums">
                {sleepHours}
              </span>
              <span className="text-sm text-[var(--c-text-2)] ml-1">jam</span>
              <div className={`text-xs ${sleepNote.cls}`}>{sleepNote.text}</div>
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
            className="w-full accent-teal cursor-pointer"
          />
          <div className="flex justify-between font-mono text-[11px] text-[var(--c-muted)] mt-1">
            <span>1</span>
            <span>12</span>
          </div>
        </div>

        <div>
          <span className="kos-label">Mood hari ini</span>
          <div className="seg grid-cols-4">
            {MOODS.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                data-active={mood === value}
                onClick={() => setMood(value)}
                className="seg-item h-16 flex flex-col items-center justify-center gap-1.5"
              >
                <Icon className="w-[18px] h-[18px]" strokeWidth={1.5} />
                <span className="text-xs">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <p className="text-[13px] text-[var(--c-text-2)]">{feedback}</p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary w-full mt-auto"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {journal.hasLog ? "Perbarui jurnal" : "Simpan jurnal"}
        </button>
      </form>
    </div>
  );
}
