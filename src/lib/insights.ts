import { INDONESIAN_MONTHS, type GenderType } from "@/lib/health";

export const CATEGORY_LABELS: Record<string, string> = {
  makan: "Makan & Minum",
  kos_tagihan: "Kos & Tagihan",
  transport: "Transportasi",
  kuliah: "Kuliah & Tugas",
  kesehatan: "Kesehatan",
  kiriman: "Kiriman Orang Tua",
  lainnya: "Lainnya",
};

export interface FinancialPlanSummary {
  remainingDaysInMonth: number;
  unpaidBillsCount: number;
  unpaidBillsTotal: number;
  availableAfterBills: number;
  dailySafeLimit: number;
  spentToday: number;
  remainingToday: number;
  avgDailySpend: number;
  projectedRunoutLabel: string;
  budgetHealth: "no_income" | "safe" | "tight" | "critical";
  headline: string;
  categoryBreakdown: Array<{ category: string; label: string; total: number }>;
}

export function computeFinancialPlan(params: {
  saldo: number;
  totalIn: number;
  monthTransactions: Array<{
    jenis: string;
    category: string;
    nominal: number;
    tanggal: string;
  }>;
  unpaidBills: Array<{ amount: number }>;
  now?: Date;
}): FinancialPlanSummary {
  const now = params.now ?? new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const currentDay = now.getDate();
  const daysInMonth = new Date(year, month, 0).getDate();
  const remainingDaysInMonth = Math.max(1, daysInMonth - currentDay + 1);

  const todayIso = `${year}-${String(month).padStart(2, "0")}-${String(currentDay).padStart(2, "0")}`;

  const unpaidBillsCount = params.unpaidBills.length;
  const unpaidBillsTotal = params.unpaidBills.reduce(
    (sum, b) => sum + Number(b.amount || 0),
    0
  );
  const availableAfterBills = params.saldo - unpaidBillsTotal;
  const dailySafeLimit =
    availableAfterBills > 0
      ? Math.floor(availableAfterBills / remainingDaysInMonth)
      : 0;

  let spentToday = 0;
  const catTotals = new Map<string, number>();
  const nonBillDayTotals = new Map<string, number>();

  for (const t of params.monthTransactions) {
    if (t.jenis !== "pengeluaran") continue;
    const amt = Number(t.nominal || 0);
    if (t.tanggal === todayIso) {
      spentToday += amt;
    }
    const cat = t.category || "lainnya";
    catTotals.set(cat, (catTotals.get(cat) ?? 0) + amt);
    if (cat !== "kos_tagihan") {
      nonBillDayTotals.set(t.tanggal, (nonBillDayTotals.get(t.tanggal) ?? 0) + amt);
    }
  }

  // Average daily non-bill spend over active spending days (up to last 7 days)
  const sortedSpendDates = Array.from(nonBillDayTotals.keys()).sort();
  let avgDailySpend = 0;
  if (sortedSpendDates.length > 0) {
    const firstDate = new Date(`${sortedSpendDates[0]}T00:00:00`);
    const todayDate = new Date(`${todayIso}T00:00:00`);
    const daysSinceFirst = Math.max(
      1,
      Math.min(7, Math.floor((todayDate.getTime() - firstDate.getTime()) / 86_400_000) + 1)
    );
    const windowStart = new Date(todayDate);
    windowStart.setDate(todayDate.getDate() - (daysSinceFirst - 1));
    const windowStartIso = `${windowStart.getFullYear()}-${String(windowStart.getMonth() + 1).padStart(2, "0")}-${String(windowStart.getDate()).padStart(2, "0")}`;

    let recentTotal = 0;
    for (const [d, amt] of nonBillDayTotals.entries()) {
      if (d >= windowStartIso) recentTotal += amt;
    }
    avgDailySpend = Math.round(recentTotal / daysSinceFirst);
  }

  const remainingToday = dailySafeLimit - spentToday;

  let budgetHealth: FinancialPlanSummary["budgetHealth"];
  let projectedRunoutLabel: string;
  let headline: string;

  if (params.totalIn <= 0 && params.saldo <= 0) {
    budgetHealth = "no_income";
    projectedRunoutLabel = "Belum ada pemasukan bulan ini";
    headline = "Catat kiriman atau saldo awal agar batas aman harian bisa dihitung.";
  } else if (availableAfterBills <= 0) {
    budgetHealth = "critical";
    projectedRunoutLabel =
      unpaidBillsTotal > 0
        ? "Saldo belum cukup menutup tagihan kos"
        : "Saldo bulan ini habis";
    headline =
      unpaidBillsTotal > 0
        ? "Sisihkan dana atau ajukan kiriman untuk menutup tagihan kos yang belum lunas."
        : "Pengeluaran sudah melewati pemasukan bulan ini.";
  } else if (avgDailySpend === 0) {
    budgetHealth = "safe";
    projectedRunoutLabel = `Aman untuk ${remainingDaysInMonth} hari ke depan`;
    headline = "Belum ada pengeluaran harian tercatat. Jatah harianmu masih utuh.";
  } else {
    const daysLasts = Math.floor(availableAfterBills / avgDailySpend);
    if (daysLasts >= remainingDaysInMonth) {
      budgetHealth = "safe";
      projectedRunoutLabel = "Cukup sampai akhir bulan";
      headline = "Ritme belanjamu aman untuk menutup kebutuhan sampai akhir bulan.";
    } else {
      const runoutDate = new Date(now);
      runoutDate.setDate(now.getDate() + Math.max(0, daysLasts));
      const monthShort = INDONESIAN_MONTHS[runoutDate.getMonth() + 1].slice(0, 3);
      projectedRunoutLabel = `Estimasi habis ${runoutDate.getDate()} ${monthShort}`;
      budgetHealth = avgDailySpend > dailySafeLimit * 1.25 ? "critical" : "tight";
      headline =
        budgetHealth === "critical"
          ? `Laju belanja (${avgDailySpend.toLocaleString("id-ID")}/hari) terlalu cepat untuk sisa bulan ini.`
          : "Pengeluaran sedikit di atas batas aman harian; rem jajan non-pokok beberapa hari.";
    }
  }

  const categoryBreakdown = Array.from(catTotals.entries())
    .map(([category, total]) => ({
      category,
      label: CATEGORY_LABELS[category] ?? category,
      total,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    remainingDaysInMonth,
    unpaidBillsCount,
    unpaidBillsTotal,
    availableAfterBills,
    dailySafeLimit,
    spentToday,
    remainingToday,
    avgDailySpend,
    projectedRunoutLabel,
    budgetHealth,
    headline,
    categoryBreakdown,
  };
}

export interface MealSuggestion {
  id: string;
  namaMenu: string;
  kategori: string;
  kalori: number;
  suggestedPortion: number;
  reason: string;
}

export function recommendMeals(params: {
  foodMaster: Array<{
    id: string;
    namaMenu: string;
    kategori: string;
    kalori: number;
  }>;
  remainingCalories: number;
  remainingBudgetToday: number;
  hasIncomeBudget: boolean;
}): MealSuggestion[] {
  const { foodMaster, remainingCalories, remainingBudgetToday, hasIncomeBudget } =
    params;
  if (foodMaster.length === 0) return [];

  // Target calorie full or exceeded -> suggest light/zero-calorie options
  if (remainingCalories <= 100) {
    const light = foodMaster
      .filter((f) => f.kalori <= 120)
      .sort((a, b) => a.kalori - b.kalori)
      .slice(0, 3);
    return light.map((f) => ({
      ...f,
      suggestedPortion: 1,
      reason:
        remainingCalories <= 0
          ? "Target kalori sudah terpenuhi, pilih asupan ringan"
          : "Mendekati target harian, pilih porsi ringan",
    }));
  }

  const desiredMealCalories = Math.min(600, Math.max(200, remainingCalories));
  const tightBudget = hasIncomeBudget && remainingBudgetToday < 20000;

  const scored = foodMaster
    .filter((f) => f.kalori >= 120)
    .map((f) => {
      const diff = Math.abs(f.kalori - desiredMealCalories);
      // Prefer affordable-sounding local staples when daily budget is tight
      const budgetBonus =
        tightBudget &&
        /telur|tempe|tahu|indomie|bubur|sayur|nasi_putih|nasi_uduk|pecel/i.test(
          f.id
        )
          ? -120
          : 0;
      return { item: f, score: diff + budgetBonus };
    })
    .sort((a, b) => a.score - b.score);

  const picked: MealSuggestion[] = [];
  const usedCategories = new Set<string>();

  // First pass: diversify categories where possible
  for (const entry of scored) {
    if (picked.length >= 3) break;
    if (!usedCategories.has(entry.item.kategori)) {
      usedCategories.add(entry.item.kategori);
      picked.push({
        ...entry.item,
        suggestedPortion: 1,
        reason: tightBudget
          ? "Ramah di sisa jatah harian dan pas untuk kalorimu"
          : `Pas untuk kebutuhan sisa ${Math.round(remainingCalories)} kkal`,
      });
    }
  }

  for (const entry of scored) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.id === entry.item.id)) {
      picked.push({
        ...entry.item,
        suggestedPortion: 1,
        reason: `Pas untuk kebutuhan sisa ${Math.round(remainingCalories)} kkal`,
      });
    }
  }

  return picked;
}

export interface ParentHealthSignal {
  area: "tidur" | "mood" | "nutrisi" | "keuangan" | "siklus";
  level: "ok" | "warn" | "alert";
  text: string;
}

export function evaluateParentHealthSignals(params: {
  nama: string;
  gender: GenderType;
  recentLogs: Array<{
    tanggal: string;
    sleepHours: number;
    mood: string;
    nutritionStatus: string;
  }>;
  daysSinceLastCycleStart: number | null;
  availableAfterBills: number;
  hasIncomeThisMonth: boolean;
  openRequestsCount: number;
  upcomingUnpaidBillsCount: number;
  avgDailyCaloriesRecent: number | null;
  calorieTarget: number;
}): {
  colorCode: "green" | "yellow" | "red";
  headline: string;
  desc: string;
  signals: ParentHealthSignal[];
  suggestedAction: string;
} {
  const {
    nama,
    gender,
    recentLogs,
    daysSinceLastCycleStart,
    availableAfterBills,
    hasIncomeThisMonth,
    openRequestsCount,
    upcomingUnpaidBillsCount,
    avgDailyCaloriesRecent,
    calorieTarget,
  } = params;

  const signals: ParentHealthSignal[] = [];
  let severity = 0; // 0 = green, 1 = yellow, 2 = red

  // 1. Sleep signal (last 3 logs)
  const sleepSlice = recentLogs.slice(0, 3);
  if (sleepSlice.length === 0) {
    signals.push({
      area: "tidur",
      level: "warn",
      text: "Belum ada catatan tidur minggu ini.",
    });
    severity = Math.max(severity, 1);
  } else {
    const avgSleep =
      sleepSlice.reduce((s, r) => s + r.sleepHours, 0) / sleepSlice.length;
    if (avgSleep < 4.5) {
      signals.push({
        area: "tidur",
        level: "alert",
        text: `Rata-rata tidur sangat kurang (${avgSleep.toFixed(1)} jam/hari).`,
      });
      severity = Math.max(severity, 2);
    } else if (avgSleep < 6) {
      signals.push({
        area: "tidur",
        level: "warn",
        text: `Jam tidur di bawah ideal (${avgSleep.toFixed(1)} jam/hari).`,
      });
      severity = Math.max(severity, 1);
    } else {
      signals.push({
        area: "tidur",
        level: "ok",
        text: `Tidur teratur (${avgSleep.toFixed(1)} jam/hari).`,
      });
    }
  }

  // 2. Mood signal
  if (sleepSlice.length > 0) {
    const toughMoodDays = sleepSlice.filter(
      (r) => r.mood === "stressed" || r.mood === "tired"
    ).length;
    const stressedDays = sleepSlice.filter((r) => r.mood === "stressed").length;
    if (stressedDays >= 2) {
      signals.push({
        area: "mood",
        level: "alert",
        text: `Tercatat sangat stres ${stressedDays} hari dalam 3 jurnal terakhir.`,
      });
      severity = Math.max(severity, 2);
    } else if (toughMoodDays >= 2) {
      signals.push({
        area: "mood",
        level: "warn",
        text: "Mood cenderung lelah atau tertekan beberapa hari terakhir.",
      });
      severity = Math.max(severity, 1);
    } else {
      signals.push({
        area: "mood",
        level: "ok",
        text: "Kondisi emosi dan mood harian stabil.",
      });
    }
  }

  // 3. Nutrition signal
  if (avgDailyCaloriesRecent !== null && calorieTarget > 0) {
    const ratio = avgDailyCaloriesRecent / calorieTarget;
    if (ratio < 0.45) {
      signals.push({
        area: "nutrisi",
        level: "alert",
        text: `Asupan makan tercatat sangat rendah (${avgDailyCaloriesRecent} kkal/hari).`,
      });
      severity = Math.max(severity, 2);
    } else if (ratio < 0.7) {
      signals.push({
        area: "nutrisi",
        level: "warn",
        text: `Asupan makan agak kurang (${avgDailyCaloriesRecent} kkal/hari).`,
      });
      severity = Math.max(severity, 1);
    } else {
      signals.push({
        area: "nutrisi",
        level: "ok",
        text: `Asupan kalori harian cukup (${avgDailyCaloriesRecent} kkal/hari).`,
      });
    }
  } else if (recentLogs.length >= 2) {
    signals.push({
      area: "nutrisi",
      level: "warn",
      text: "Anak mengisi jurnal tetapi belum mencatat menu makan.",
    });
    severity = Math.max(severity, 1);
  }

  // 4. Financial signal
  if (hasIncomeThisMonth && availableAfterBills <= 0) {
    signals.push({
      area: "keuangan",
      level: "alert",
      text: "Saldo bersih setelah tagihan kos sudah menipis atau minus.",
    });
    severity = Math.max(severity, 2);
  } else if (upcomingUnpaidBillsCount > 0 || openRequestsCount > 0) {
    signals.push({
      area: "keuangan",
      level: "warn",
      text:
        openRequestsCount > 0
          ? `Ada ${openRequestsCount} permintaan/kabar kos menunggu respons.`
          : `Ada ${upcomingUnpaidBillsCount} tagihan kos mendekati jatuh tempo.`,
    });
    severity = Math.max(severity, 1);
  } else if (hasIncomeThisMonth) {
    signals.push({
      area: "keuangan",
      level: "ok",
      text: "Saldo dompet kos cukup menutup kebutuhan saat ini.",
    });
  }

  // 5. Female cycle privacy-safe signal
  if (
    gender === "P" &&
    daysSinceLastCycleStart !== null &&
    daysSinceLastCycleStart >= 0 &&
    daysSinceLastCycleStart <= 5
  ) {
    signals.push({
      area: "siklus",
      level: "warn",
      text: "Ada fluktuasi fisik alami minggu ini. Berikan dukungan ekstra.",
    });
    severity = Math.max(severity, 1);
  }

  const colorCode = severity >= 2 ? "red" : severity === 1 ? "yellow" : "green";

  const headline =
    colorCode === "red"
      ? "Peringatan dini"
      : colorCode === "yellow"
      ? "Perlu perhatian"
      : "Aman dan stabil";

  const primaryConcern =
    signals.find((s) => s.level === "alert") ??
    signals.find((s) => s.level === "warn");

  const desc =
    primaryConcern?.text ??
    `Pola tidur, mood, nutrisi, dan keuangan ${nama} terjaga dengan baik.`;

  const suggestedAction =
    colorCode === "red"
      ? openRequestsCount > 0 || (hasIncomeThisMonth && availableAfterBills <= 0)
        ? "Cek panel permintaan/uang saku atau hubungi anak lewat obrolan keluarga."
        : "Sapa anak lewat obrolan keluarga dan ingatkan untuk istirahat serta makan teratur."
      : colorCode === "yellow"
      ? "Kirim pesan penyemangat atau validasi jurnal hari ini agar ritme sehatnya tetap terjaga."
      : "Pertahankan validasi harian untuk menjaga streak konsisten anak.";

  return { colorCode, headline, desc, signals, suggestedAction };
}
