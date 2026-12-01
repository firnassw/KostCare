"use client";

import React, { useMemo, useState } from "react";
import { Check, Loader2, Search, Sparkles, UtensilsCrossed, X } from "lucide-react";
import { Modal } from "@/components/shared/modal";
import {
  MEAL_KIND_DEFAULTS,
  PLATE_COMPONENTS,
  estimateFoodCalories,
  type MealKind,
} from "@/lib/calorie-estimator";
import { calculateCalorieTarget } from "@/lib/health";
import { formatNumberDots, formatRupiah, parseNumberDots } from "@/lib/utils";
import type { StudentBootstrapData } from "./types";

interface NutritionCardProps {
  nutrition: StudentBootstrapData["nutrition"];
  defaultGender: "L" | "P";
  onUpdated: () => Promise<void>;
  onNotify?: (msg: string) => void;
}

const nf = new Intl.NumberFormat("id-ID");

export function NutritionCard({
  nutrition,
  defaultGender,
  onUpdated,
  onNotify,
}: NutritionCardProps) {
  const [entryMode, setEntryMode] = useState<"catalog" | "plate" | "custom">("catalog");
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("Semua");
  const [selectedFood, setSelectedFood] = useState<{
    id: string;
    namaMenu: string;
    kalori: number;
  } | null>(null);

  // Plate builder state (zero calorie input needed)
  const [plateIds, setPlateIds] = useState<string[]>([]);

  // Free-text auto-estimated custom meal
  const [customName, setCustomName] = useState("");
  const [mealKind, setMealKind] = useState<MealKind>("heavy");
  const [overrideCalories, setOverrideCalories] = useState(false);
  const [manualCalories, setManualCalories] = useState("");

  const [porsi, setPorsi] = useState("1");
  const [hargaText, setHargaText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Target calculator modal
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [bb, setBb] = useState(String(nutrition.targetProfile?.bb ?? 60));
  const [tb, setTb] = useState(String(nutrition.targetProfile?.tb ?? 170));
  const [umur, setUmur] = useState(String(nutrition.targetProfile?.umur ?? 20));
  const [gender, setGender] = useState<"L" | "P">(
    nutrition.targetProfile?.gender ?? defaultGender
  );
  const [activityLevel, setActivityLevel] = useState(
    String(nutrition.targetProfile?.activityLevel ?? 1.375)
  );
  const [goal, setGoal] = useState<"cutting" | "maintenance" | "bulking">(
    nutrition.targetProfile?.goal ?? "maintenance"
  );
  const [savingTarget, setSavingTarget] = useState(false);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of nutrition.foodMaster) {
      set.add(item.kategori);
    }
    return ["Semua", ...Array.from(set)];
  }, [nutrition.foodMaster]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2 && activeCategory === "Semua") return [];
    return nutrition.foodMaster
      .filter((item) => {
        const matchCat =
          activeCategory === "Semua" || item.kategori === activeCategory;
        const matchQuery =
          q.length < 2 ||
          item.namaMenu.toLowerCase().includes(q) ||
          item.kategori.toLowerCase().includes(q);
        return matchCat && matchQuery;
      })
      .slice(0, 12);
  }, [query, activeCategory, nutrition.foodMaster]);

  const plateSummary = useMemo(() => {
    const chosen = PLATE_COMPONENTS.filter((c) => plateIds.includes(c.id));
    const calories = chosen.reduce((s, c) => s + c.calories, 0);
    const label = chosen.map((c) => c.label).join(" + ");
    return { chosen, calories, label };
  }, [plateIds]);

  const autoEstimate = useMemo(
    () => estimateFoodCalories(customName, mealKind),
    [customName, mealKind]
  );

  const previewTarget = useMemo(() => {
    const w = Number(bb);
    const h = Number(tb);
    const a = Number(umur);
    if (!w || !h || !a) return nutrition.target;
    return calculateCalorieTarget({
      bb: w,
      tb: h,
      umur: a,
      gender,
      activityLevel: Number(activityLevel) || 1.375,
      goal,
    });
  }, [bb, tb, umur, gender, activityLevel, goal, nutrition.target]);

  const pct =
    nutrition.target > 0
      ? Math.min(100, Math.round((nutrition.consumed / nutrition.target) * 100))
      : 0;
  const over = nutrition.consumed >= nutrition.target && nutrition.target > 0;
  const barColor = over ? "bg-kos-danger" : pct >= 80 ? "bg-amber-warm" : "bg-teal";
  const remaining = Math.max(0, nutrition.target - nutrition.consumed);

  const canSubmit =
    entryMode === "catalog"
      ? Boolean(selectedFood)
      : entryMode === "plate"
      ? plateSummary.chosen.length > 0
      : customName.trim().length >= 2;

  const submitFoodPayload = async (payload: {
    foodMasterId?: string;
    customName?: string;
    customCalories?: number;
    mealKind?: MealKind;
    porsi: number;
    harga: number;
  }) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/student/foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setSelectedFood(null);
        setPlateIds([]);
        setCustomName("");
        setOverrideCalories(false);
        setManualCalories("");
        setQuery("");
        setActiveCategory("Semua");
        setPorsi("1");
        setHargaText("");
        await onUpdated();
        onNotify?.(
          payload.harga > 0
            ? "Makanan & pengeluaran tercatat, stamina diperbarui."
            : "Makanan tercatat, stamina hari ini diperbarui."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitFood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const portionNum = Number(porsi);
    const priceNum = parseNumberDots(hargaText);

    if (entryMode === "catalog" && selectedFood) {
      await submitFoodPayload({
        foodMasterId: selectedFood.id,
        porsi: portionNum,
        harga: priceNum,
      });
    } else if (entryMode === "plate" && plateSummary.chosen.length > 0) {
      await submitFoodPayload({
        customName: plateSummary.label,
        customCalories: plateSummary.calories,
        porsi: portionNum,
        harga: priceNum,
      });
    } else if (entryMode === "custom") {
      await submitFoodPayload({
        customName: customName.trim(),
        mealKind,
        customCalories:
          overrideCalories && manualCalories !== ""
            ? Number(manualCalories)
            : undefined,
        porsi: portionNum,
        harga: priceNum,
      });
    }
  };

  const handleQuickRecent = async (meal: StudentBootstrapData["nutrition"]["recentMeals"][number]) => {
    if (submitting) return;
    if (meal.foodMasterId) {
      await submitFoodPayload({
        foodMasterId: meal.foodMasterId,
        porsi: 1,
        harga: meal.lastPrice,
      });
    } else {
      await submitFoodPayload({
        customName: meal.namaMenu,
        customCalories: meal.unitCalories,
        porsi: 1,
        harga: meal.lastPrice,
      });
    }
  };

  const handleDeleteFood = async (id: number) => {
    const res = await fetch(`/api/student/foods/${id}`, { method: "DELETE" });
    if (res.ok) {
      await onUpdated();
      onNotify?.("Catatan makan dihapus.");
    }
  };

  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTarget(true);
    try {
      const res = await fetch("/api/student/calorie-target", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bb,
          tb,
          umur,
          gender,
          activityLevel: Number(activityLevel),
          goal,
        }),
      });
      if (res.ok) {
        setTargetModalOpen(false);
        await onUpdated();
        onNotify?.("Target kalori harian diperbarui.");
      }
    } finally {
      setSavingTarget(false);
    }
  };

  return (
    <div id="section-makan" className="kos-card">
      <div className="kos-card-head">
        <span className="kos-card-title">Makan hari ini</span>
        <button
          type="button"
          onClick={() => setTargetModalOpen(true)}
          className="btn btn-secondary btn-sm"
        >
          Atur kebutuhan kalori
        </button>
      </div>

      <div className="grid lg:grid-cols-2">
        <div className="p-6 space-y-5 lg:border-r border-[var(--c-border)]">
          <div className="p-4 rounded-xl bg-[var(--c-raised)]/70 border border-[var(--c-border)]">
            <div className="flex items-baseline justify-between mb-2.5">
              <div>
                <span className="font-display text-2xl font-bold tabular-nums">
                  {nf.format(Math.round(nutrition.consumed))}
                </span>
                <span className="text-sm text-[var(--c-text-2)]">
                  {" "}/ {nf.format(nutrition.target)} kkal
                </span>
              </div>
              <span className={`text-xs font-semibold ${over ? "text-kos-danger" : "text-teal"}`}>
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

          {/* 1-tap Frequent Meals */}
          {nutrition.recentMeals.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-[var(--color-muted)]">Sering kamu makan (1 klik langsung catat)</div>
              <div className="flex flex-wrap gap-1.5">
                {nutrition.recentMeals.map((meal) => (
                  <button
                    key={meal.namaMenu}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleQuickRecent(meal)}
                    className="px-3 py-1.5 rounded-[10px] text-xs font-medium bg-[var(--color-paper-2)] border border-[var(--color-rule)] hover:border-teal transition-colors cursor-pointer text-left"
                  >
                    <span>{meal.namaMenu}</span>
                    {meal.lastPrice > 0 && (
                      <span className="dose-register-label text-xs text-[var(--color-muted)] ml-1.5">
                        Rp {Math.round(meal.lastPrice / 1000)}rb
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Smart Suggestions */}
          {nutrition.recommendations.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-teal">
                <Sparkles className="w-3.5 h-3.5" />
                Saran menu sesuai sisa kalori dan dompetmu
              </div>
              <div className="grid gap-1.5">
                {nutrition.recommendations.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => {
                      setEntryMode("catalog");
                      setSelectedFood({
                        id: rec.id,
                        namaMenu: rec.namaMenu,
                        kalori: rec.kalori,
                      });
                      setPorsi(String(rec.suggestedPortion));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-[10px] border border-[var(--color-rule)] bg-[var(--color-paper-2)]/60 hover:border-teal text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-kos-text truncate">{rec.namaMenu}</div>
                      <div className="text-xs text-[var(--color-muted)] truncate">{rec.reason}</div>
                    </div>
                    <span className="text-xs text-teal flex-shrink-0 whitespace-nowrap">
                      ~<span className="dose-register-label">{rec.kalori}</span> kkal
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 3 User-Friendly Input Modes */}
          <div className="seg grid-cols-3">
            <button
              type="button"
              data-active={entryMode === "catalog"}
              onClick={() => setEntryMode("catalog")}
              className="seg-item text-xs"
            >
              Cari menu
            </button>
            <button
              type="button"
              data-active={entryMode === "plate"}
              onClick={() => setEntryMode("plate")}
              className="seg-item text-xs"
            >
              Rakit piring
            </button>
            <button
              type="button"
              data-active={entryMode === "custom"}
              onClick={() => setEntryMode("custom")}
              className="seg-item text-xs"
            >
              Ketik bebas
            </button>
          </div>

          <form onSubmit={handleSubmitFood} className="space-y-4">
            {entryMode === "catalog" && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => {
                    const active = activeCategory === cat;
                    const cleanLabel = cat.replace(/^[^\p{L}\p{N}]+\s*/u, "");
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                          active
                            ? "bg-teal text-[var(--on-accent)] border-teal"
                            : "bg-[var(--c-raised)] border-[var(--c-border)] text-[var(--c-text-2)] hover:text-[var(--c-text)]"
                        }`}
                      >
                        {cleanLabel}
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <Search
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--c-muted)]"
                    strokeWidth={1.6}
                  />
                  <input
                    id="foodSearch"
                    type="text"
                    aria-label="Cari menu lokal"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari menu: nasi goreng, geprek, es teh..."
                    className="kos-input pl-10"
                  />

                  {searchResults.length > 0 && (
                    <div className="absolute left-0 right-0 mt-2 z-30 max-h-60 overflow-y-auto p-1.5 rounded-xl border border-[var(--c-border-strong)] bg-[var(--c-surface)] shadow-[var(--shadow-float)] kos-rise">
                      {searchResults.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedFood(item);
                            setQuery("");
                            setActiveCategory("Semua");
                          }}
                          className="w-full h-11 px-3 rounded-[8px] text-left hover:bg-[var(--color-paper-2)] flex items-center justify-between gap-3 transition-colors"
                        >
                          <span className="text-sm text-kos-text truncate">{item.namaMenu}</span>
                          <span className="text-xs text-teal flex-shrink-0 whitespace-nowrap">
                            ~<span className="dose-register-label">{item.kalori}</span> kkal
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="h-11 px-3.5 rounded-[10px] border border-dashed border-[var(--color-rule-strong)] flex items-center justify-between text-sm bg-[var(--color-paper-2)]/50">
                  {selectedFood ? (
                    <>
                      <span className="truncate font-medium text-kos-text">{selectedFood.namaMenu}</span>
                      <span className="text-xs text-teal whitespace-nowrap">
                        ~<span className="dose-register-label">{selectedFood.kalori}</span> kkal
                      </span>
                    </>
                  ) : (
                    <span className="text-[var(--color-muted)]">
                      Pilih dari saran, kategori, atau pencarian
                    </span>
                  )}
                </div>
              </div>
            )}

            {entryMode === "plate" && (
              <div className="space-y-3">
                <div className="text-xs text-[var(--color-ink-2)] flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-teal" />
                  Tap komponen lauk di piringmu (kalori dihitung otomatis):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PLATE_COMPONENTS.map((comp) => {
                    const active = plateIds.includes(comp.id);
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() =>
                          setPlateIds((prev) =>
                            prev.includes(comp.id)
                              ? prev.filter((id) => id !== comp.id)
                              : [...prev, comp.id]
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-kos-text"
                            : "bg-[var(--color-paper-2)] border-[var(--color-rule)] text-[var(--color-ink-2)] hover:text-kos-text"
                        }`}
                      >
                        {active && <Check className="w-3 h-3 text-teal" />}
                        {comp.label}
                      </button>
                    );
                  })}
                </div>
                <div className="p-3 rounded-[10px] bg-[var(--color-paper-2)]/60 border border-[var(--color-rule)] flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-kos-text">
                    {plateSummary.chosen.length > 0
                      ? plateSummary.label
                      : "Belum ada komponen dipilih"}
                  </span>
                  <span className="text-teal font-semibold flex-shrink-0 whitespace-nowrap">
                    ~<span className="dose-register-label">{plateSummary.calories}</span> kkal
                  </span>
                </div>
              </div>
            )}

            {entryMode === "custom" && (
              <div className="space-y-3">
                <div>
                  <label className="kos-label" htmlFor="customFoodName">
                    Tulis nama makanan / minuman
                  </label>
                  <input
                    id="customFoodName"
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Contoh: Nasi campur ayam, Kopi susu, Cilok"
                    className="kos-input"
                    required
                  />
                </div>

                <div>
                  <span className="kos-label">Jenis makanan (untuk estimasi otomatis)</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(Object.entries(MEAL_KIND_DEFAULTS) as Array<[MealKind, { label: string }]>).map(
                      ([kind, info]) => (
                        <button
                          key={kind}
                          type="button"
                          onClick={() => setMealKind(kind)}
                          className={`py-2 px-2.5 rounded-[10px] text-xs font-medium border transition-colors cursor-pointer ${
                            mealKind === kind
                              ? "bg-[var(--color-accent-soft)] border-[var(--color-accent)] text-kos-text"
                              : "bg-[var(--color-paper-2)] border-[var(--color-rule)] text-[var(--color-ink-2)]"
                          }`}
                        >
                          {info.label}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="p-3 rounded-[10px] bg-[var(--color-paper-2)]/65 border border-[var(--color-rule)] flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-medium text-kos-text">
                      Perkiraan otomatis:{" "}
                      <span className="text-teal font-semibold">
                        ~<span className="dose-register-label">{overrideCalories && manualCalories ? manualCalories : autoEstimate.calories}</span> kkal
                      </span>
                    </div>
                    <div className="text-xs text-[var(--color-muted)]">
                      {autoEstimate.note}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOverrideCalories((o) => !o)}
                    className="text-xs font-medium text-teal hover:underline flex-shrink-0"
                  >
                    {overrideCalories ? "Pakai otomatis" : "Ubah manual"}
                  </button>
                </div>

                {overrideCalories && (
                  <div>
                    <label className="kos-label" htmlFor="manualCalInput">
                      Kalori manual (opsional, per 1 porsi)
                    </label>
                    <input
                      id="manualCalInput"
                      type="number"
                      min={0}
                      max={5000}
                      value={manualCalories}
                      onChange={(e) => setManualCalories(e.target.value)}
                      placeholder={String(autoEstimate.calories)}
                      className="kos-input font-mono"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="kos-label" htmlFor="porsi">
                  Ukuran / Porsi
                </label>
                <select
                  id="porsi"
                  value={porsi}
                  onChange={(e) => setPorsi(e.target.value)}
                  className="kos-input"
                >
                  <option value="0.5">Kecil / Setengah (0,5×)</option>
                  <option value="1">Sedang / Normal (1×)</option>
                  <option value="1.5">Besar / Jumbo (1,5×)</option>
                  <option value="2">Dua porsi (2×)</option>
                </select>
              </div>
              <div>
                <label className="kos-label" htmlFor="harga">
                  Harga (opsional → dompet)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-[var(--c-muted)]">
                    Rp
                  </span>
                  <input
                    id="harga"
                    type="text"
                    inputMode="numeric"
                    value={hargaText}
                    onChange={(e) => setHargaText(formatNumberDots(e.target.value))}
                    placeholder="0"
                    className="kos-input pl-10 font-mono tabular-nums"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={!canSubmit || submitting}
              className="btn btn-primary w-full"
            >
              {submitting && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              Catat makanan
            </button>
          </form>
        </div>

        <div className="p-6 border-t lg:border-t-0 border-[var(--color-rule)]">
          <div className="flex items-center justify-between mb-3">
            <span className="kos-label mb-0">Sudah dimakan hari ini</span>
            <span className="text-xs text-[var(--color-muted)]">
              <span className="dose-register-label font-medium text-kos-text">{nutrition.foodLogs.length}</span> menu
            </span>
          </div>
          {nutrition.foodLogs.length === 0 ? (
            <div className="rounded-[10px] border border-dashed border-[var(--color-rule-strong)] p-8 text-center">
              <p className="text-sm text-[var(--color-ink-2)] mb-1">
                Belum ada makanan dicatat hari ini
              </p>
              <p className="text-xs text-[var(--color-muted)]">
                Gunakan Rakit Piring atau Ketik Bebas, kalori diperkirakan otomatis untukmu
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--color-rule)]">
              {nutrition.foodLogs.map((log) => {
                const dot =
                  log.warnaKategori === "danger"
                    ? "bg-kos-danger"
                    : log.warnaKategori === "warning"
                    ? "bg-amber-warm"
                    : "bg-teal";
                return (
                  <li key={log.id} className="group h-14 flex items-center gap-3">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dot}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-kos-text truncate">{log.namaMenu}</div>
                      <div className="text-xs text-[var(--color-muted)]">
                        <span className="dose-register-label">{String(log.porsi).replace(".", ",")}×</span>
                        {log.harga > 0 ? (
                          <>
                            {" "}
                            <span className="dose-register-label">{formatRupiah(log.harga)}</span>
                          </>
                        ) : (
                          ""
                        )}
                      </div>
                    </div>
                    <span className="text-sm font-medium text-kos-text whitespace-nowrap">
                      ~<span className="dose-register-label">{nf.format(Math.round(log.totalKalori))}</span> kkal
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteFood(log.id)}
                      aria-label={`Hapus ${log.namaMenu} dan pengeluarannya`}
                      className="btn btn-ghost btn-icon w-9 h-9 opacity-65 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <X className="w-4 h-4" strokeWidth={1.75} />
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
        title="Kebutuhan kalori harian"
      >
        <form onSubmit={handleSaveTarget} className="space-y-4">
          <div className="p-4 rounded-xl bg-[var(--c-tinted)] border border-teal/25 flex items-center justify-between">
            <span className="text-xs font-medium">Estimasi target harianmu</span>
            <span className="font-display text-2xl font-bold text-teal tabular-nums">
              {nf.format(previewTarget)} kkal
            </span>
          </div>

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
            <label className="kos-label" htmlFor="activity">Aktivitas harian</label>
            <select
              id="activity"
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value)}
              className="kos-input"
            >
              <option value="1.2">Lebih banyak duduk / di kamar kos</option>
              <option value="1.375">Kuliah normal &amp; jalan kaki ringan</option>
              <option value="1.55">Aktif organisasi / olahraga rutin</option>
            </select>
          </div>

          <div>
            <label className="kos-label" htmlFor="goal">Tujuan</label>
            <select
              id="goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value as "cutting" | "maintenance" | "bulking")}
              className="kos-input"
            >
              <option value="cutting">Turun berat badan (defisit ringan)</option>
              <option value="maintenance">Jaga berat badan &amp; stamina</option>
              <option value="bulking">Naik berat badan (surplus)</option>
            </select>
          </div>

          <button type="submit" disabled={savingTarget} className="btn btn-primary w-full">
            {savingTarget && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            Simpan target ({nf.format(previewTarget)} kkal)
          </button>
        </form>
      </Modal>
    </div>
  );
}
