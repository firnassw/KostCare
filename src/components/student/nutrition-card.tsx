"use client";

import React, { useMemo, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { Modal } from "@/components/shared/modal";
import { formatNumberDots, formatRupiah, parseNumberDots } from "@/lib/utils";
import type { StudentBootstrapData } from "./types";

interface NutritionCardProps {
  nutrition: StudentBootstrapData["nutrition"];
  defaultGender: "L" | "P";
  onUpdated: () => Promise<void>;
}

const nf = new Intl.NumberFormat("id-ID");

export function NutritionCard({
  nutrition,
  defaultGender,
  onUpdated,
}: NutritionCardProps) {
  const [query, setQuery] = useState("");
  const [selectedFood, setSelectedFood] = useState<{
    id: string;
    namaMenu: string;
    kalori: number;
  } | null>(null);
  const [porsi, setPorsi] = useState("1");
  const [hargaText, setHargaText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [bb, setBb] = useState(String(nutrition.targetProfile?.bb ?? 60));
  const [tb, setTb] = useState(String(nutrition.targetProfile?.tb ?? 170));
  const [umur, setUmur] = useState(String(nutrition.targetProfile?.umur ?? 20));
  const [gender, setGender] = useState<"L" | "P">(
    nutrition.targetProfile?.gender ?? defaultGender
  );
  const [goal, setGoal] = useState<"cutting" | "maintenance" | "bulking">(
    nutrition.targetProfile?.goal ?? "maintenance"
  );
  const [savingTarget, setSavingTarget] = useState(false);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return nutrition.foodMaster
      .filter(
        (item) =>
          item.namaMenu.toLowerCase().includes(q) ||
          item.kategori.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [query, nutrition.foodMaster]);

  const pct =
    nutrition.target > 0
      ? Math.min(100, Math.round((nutrition.consumed / nutrition.target) * 100))
      : 0;
  const over = nutrition.consumed >= nutrition.target && nutrition.target > 0;
  const barColor = over ? "bg-kos-danger" : pct >= 80 ? "bg-kos-warn" : "bg-teal";
  const remaining = Math.max(0, nutrition.target - nutrition.consumed);

  const handleSubmitFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFood) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/student/foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foodMasterId: selectedFood.id,
          porsi: Number(porsi),
          harga: parseNumberDots(hargaText),
        }),
      });
      if (res.ok) {
        setSelectedFood(null);
        setQuery("");
        setPorsi("1");
        setHargaText("");
        await onUpdated();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteFood = async (id: number) => {
    const res = await fetch(`/api/student/foods/${id}`, { method: "DELETE" });
    if (res.ok) await onUpdated();
  };

  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTarget(true);
    try {
      const res = await fetch("/api/student/calorie-target", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bb, tb, umur, gender, goal }),
      });
      if (res.ok) {
        setTargetModalOpen(false);
        await onUpdated();
      }
    } finally {
      setSavingTarget(false);
    }
  };

  return (
    <div className="kos-card">
      <div className="kos-card-head">
        <span className="kos-card-title">Makan hari ini</span>
        <button
          type="button"
          onClick={() => setTargetModalOpen(true)}
          className="btn btn-ghost btn-sm"
        >
          Atur target
        </button>
      </div>

      <div className="grid lg:grid-cols-2">
        {/* Left: target and logging */}
        <div className="p-6 space-y-6 lg:border-r border-[var(--c-border)]">
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <span className="font-mono text-2xl font-medium tabular-nums">
                  {nf.format(Math.round(nutrition.consumed))}
                </span>
                <span className="text-sm text-[var(--c-text-2)]">
                  {" "}/ {nf.format(nutrition.target)} kkal
                </span>
              </div>
              <span className={`text-xs ${over ? "text-kos-danger" : "text-[var(--c-muted)]"}`}>
                {over ? "Melewati target" : `Sisa ${nf.format(remaining)} kkal`}
              </span>
            </div>
            <div className="kos-bar">
              <div
                className={`w-full origin-left ${barColor}`}
                style={{ transform: `scaleX(${pct / 100})` }}
              />
            </div>
          </div>

          <div className="relative">
            <label className="kos-label" htmlFor="foodSearch">
              Cari menu lokal
            </label>
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--c-muted)]"
                strokeWidth={1.5}
              />
              <input
                id="foodSearch"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nasi goreng, ayam geprek, es teh"
                className="kos-input pl-9"
              />
            </div>

            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-2 z-30 max-h-64 overflow-y-auto p-1 rounded-xl border border-[var(--c-border)] bg-[var(--c-surface)] shadow-[var(--shadow-float)] kos-rise">
                {searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedFood(item);
                      setQuery("");
                    }}
                    className="w-full h-11 px-3 rounded-lg text-left hover:bg-[var(--c-raised)] flex items-center justify-between gap-3 transition-colors"
                  >
                    <span className="text-sm truncate">{item.namaMenu}</span>
                    <span className="font-mono text-xs text-[var(--c-muted)] tabular-nums flex-shrink-0">
                      {item.kalori} kkal
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleSubmitFood} className="space-y-4">
            <div className="h-10 px-3 rounded-lg border border-dashed border-[var(--c-border-strong)] flex items-center justify-between text-sm">
              {selectedFood ? (
                <>
                  <span className="truncate">{selectedFood.namaMenu}</span>
                  <span className="font-mono text-xs text-[var(--c-muted)] tabular-nums">
                    {selectedFood.kalori} kkal
                  </span>
                </>
              ) : (
                <span className="text-[var(--c-muted)]">Pilih menu dari pencarian</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="kos-label" htmlFor="porsi">
                  Porsi
                </label>
                <select
                  id="porsi"
                  value={porsi}
                  onChange={(e) => setPorsi(e.target.value)}
                  className="kos-input"
                >
                  <option value="0.5">Setengah (0,5×)</option>
                  <option value="1">Normal (1×)</option>
                  <option value="1.5">Jumbo (1,5×)</option>
                  <option value="2">Dua porsi (2×)</option>
                </select>
              </div>
              <div>
                <label className="kos-label" htmlFor="harga">
                  Harga, masuk dompet
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[var(--c-muted)]">
                    Rp
                  </span>
                  <input
                    id="harga"
                    type="text"
                    inputMode="numeric"
                    value={hargaText}
                    onChange={(e) => setHargaText(formatNumberDots(e.target.value))}
                    placeholder="0"
                    className="kos-input pl-9 font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!selectedFood || submitting}
              className="btn btn-primary w-full"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Catat makanan
            </button>
          </form>
        </div>

        {/* Right: today's log */}
        <div className="p-6 border-t lg:border-t-0 border-[var(--c-border)]">
          <div className="flex items-center justify-between mb-3">
            <span className="kos-label mb-0">Sudah dimakan</span>
            <span className="kos-meta font-mono tabular-nums">
              {nutrition.foodLogs.length} menu
            </span>
          </div>
          {nutrition.foodLogs.length === 0 ? (
            <p className="text-[13px] text-[var(--c-muted)] py-8 text-center">
              Belum ada makanan dicatat hari ini
            </p>
          ) : (
            <ul className="divide-y divide-[var(--c-border)]">
              {nutrition.foodLogs.map((log) => {
                const dot =
                  log.warnaKategori === "danger"
                    ? "bg-kos-danger"
                    : log.warnaKategori === "warning"
                    ? "bg-kos-warn"
                    : "bg-teal";
                return (
                  <li key={log.id} className="group h-14 flex items-center gap-3">
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dot}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm truncate">{log.namaMenu}</div>
                      <div className="kos-meta font-mono tabular-nums">
                        {String(log.porsi).replace(".", ",")}×
                        {log.harga > 0 ? ` · ${formatRupiah(log.harga)}` : ""}
                      </div>
                    </div>
                    <span className="font-mono text-sm tabular-nums">
                      {nf.format(Math.round(log.totalKalori))} kkal
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteFood(log.id)}
                      aria-label={`Hapus ${log.namaMenu} dan pengeluarannya`}
                      className="btn btn-ghost btn-icon w-8 h-8 opacity-60 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <X className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <Modal
        open={targetModalOpen}
        onClose={() => setTargetModalOpen(false)}
        title="Target kalori harian"
      >
        <form onSubmit={handleSaveTarget} className="space-y-4">
          <p className="text-[13px] text-[var(--c-text-2)] -mt-1">
            Dihitung dengan rumus BMR dan TDEE
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="kos-label" htmlFor="bb">Berat badan (kg)</label>
              <input id="bb" type="number" min={20} max={300} value={bb} onChange={(e) => setBb(e.target.value)} className="kos-input font-mono" required />
            </div>
            <div>
              <label className="kos-label" htmlFor="tb">Tinggi badan (cm)</label>
              <input id="tb" type="number" min={100} max={250} value={tb} onChange={(e) => setTb(e.target.value)} className="kos-input font-mono" required />
            </div>
            <div>
              <label className="kos-label" htmlFor="umur">Umur (tahun)</label>
              <input id="umur" type="number" min={10} max={100} value={umur} onChange={(e) => setUmur(e.target.value)} className="kos-input font-mono" required />
            </div>
            <div>
              <label className="kos-label" htmlFor="gender">Jenis kelamin</label>
              <select id="gender" value={gender} onChange={(e) => setGender(e.target.value as "L" | "P")} className="kos-input">
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="kos-label" htmlFor="goal">Tujuan</label>
            <select
              id="goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value as "cutting" | "maintenance" | "bulking")}
              className="kos-input"
            >
              <option value="cutting">Turun berat badan (defisit)</option>
              <option value="maintenance">Jaga berat badan</option>
              <option value="bulking">Naik berat badan (surplus)</option>
            </select>
          </div>

          <button type="submit" disabled={savingTarget} className="btn btn-primary w-full">
            {savingTarget && <Loader2 className="w-4 h-4 animate-spin" />}
            Simpan target
          </button>
        </form>
      </Modal>
    </div>
  );
}
