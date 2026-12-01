export type MoodType = "excellent" | "good" | "tired" | "stressed";
export type NutritionStatus = "good" | "low" | "none";
export type CalorieGoal = "cutting" | "maintenance" | "bulking";
export type GenderType = "L" | "P";

/** Compute daily stamina score (0-100) from sleep, nutrition, and mood. */
export function calculateStaminaScore(
  sleepHours: number,
  nutritionStatus: NutritionStatus,
  mood: MoodType
): number {
  let score = 0;

  if (sleepHours >= 7) score += 50;
  else if (sleepHours >= 5) score += 30;
  else score += 10;

  if (nutritionStatus === "good") score += 30;
  else if (nutritionStatus === "low") score += 15;

  if (mood === "excellent" || mood === "good") score += 20;
  else if (mood === "tired") score += 10;

  return score;
}

/** Derive nutrition status from consumed vs target daily calories. */
export function deriveNutritionStatus(
  consumedCalories: number,
  targetCalories: number
): NutritionStatus {
  if (targetCalories <= 0 || consumedCalories <= 0) return "none";
  const pct = (consumedCalories / targetCalories) * 100;
  if (pct >= 75 && pct <= 115) return "good";
  if (pct >= 40) return "low";
  return "none";
}

/** Calculate Mifflin-St Jeor BMR and TDEE-based calorie target. */
export function calculateCalorieTarget(params: {
  bb: number;
  tb: number;
  umur: number;
  gender: GenderType;
  activityLevel?: number;
  goal: CalorieGoal;
}): number {
  const { bb, tb, umur, gender, activityLevel = 1.375, goal } = params;
  const bmr =
    gender === "L"
      ? 10 * bb + 6.25 * tb - 5 * umur + 5
      : 10 * bb + 6.25 * tb - 5 * umur - 161;

  const tdee = bmr * activityLevel;
  const adjusted =
    goal === "cutting" ? tdee - 500 : goal === "bulking" ? tdee + 500 : tdee;

  return Math.max(1000, Math.round(adjusted));
}

export function determineFoodColorCategory(totalCalories: number): string {
  if (totalCalories > 600) return "danger";
  if (totalCalories >= 400) return "warning";
  return "success";
}

export function evaluateParentStatus(params: {
  nama: string;
  recentLogs: Array<{ sleepHours: number }>;
  gender: GenderType;
  daysSinceLastCycleStart: number | null;
}): { colorCode: "green" | "yellow" | "red"; desc: string } {
  const { nama, recentLogs, gender, daysSinceLastCycleStart } = params;

  if (recentLogs.length === 0) {
    return {
      colorCode: "yellow",
      desc: "Belum ada catatan kesehatan minggu ini.",
    };
  }

  const avgSleep =
    recentLogs.reduce((acc, row) => acc + row.sleepHours, 0) / recentLogs.length;

  let colorCode: "green" | "yellow" | "red";
  let desc: string;

  if (avgSleep >= 6) {
    colorCode = "green";
    desc = `Pola tidur dan nutrisi ${nama} cukup teratur.`;
  } else if (avgSleep >= 4) {
    colorCode = "yellow";
    desc = "Indikator stamina menurun. Kemungkinan karena kurang istirahat.";
  } else {
    colorCode = "red";
    desc = "Pola hidup sangat tidak teratur. Indikator menunjukkan akumulasi kurang tidur.";
  }

  if (
    gender === "P" &&
    daysSinceLastCycleStart !== null &&
    daysSinceLastCycleStart >= 0 &&
    daysSinceLastCycleStart <= 5
  ) {
    colorCode = colorCode === "red" ? "red" : "yellow";
    desc = "Sistem mencatat ada fluktuasi siklus fisik alami minggu ini. Berikan semangat ekstra.";
  }

  return { colorCode, desc };
}

export const MOOD_LABELS: Record<string, string> = {
  excellent: "Sangat baik",
  good: "Biasa saja",
  tired: "Agak capek",
  stressed: "Stres",
};

export const INDONESIAN_MONTHS = [
  "",
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function getTodayDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateString(date = new Date()): string {
  const d = new Date(date);
  d.setDate(d.getDate() - 1);
  return getTodayDateString(d);
}
