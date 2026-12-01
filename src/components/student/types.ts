import type { GenderType, MoodType } from "@/lib/health";
import type { FinancialPlanSummary, MealSuggestion } from "@/lib/insights";

export interface StudentBootstrapData {
  user: {
    id: number;
    nama: string;
    username: string;
    gender: GenderType;
    pairingCode: string;
    noSos: string | null;
    currentStreak: number;
  };
  journal: {
    hasLog: boolean;
    isValidated: boolean;
    sleepHours: number;
    mood: MoodType;
    nutritionStatus: string;
    stamina: number;
    parentMessage: string | null;
  };
  nutrition: {
    target: number;
    targetProfile: {
      bb: number;
      tb: number;
      umur: number;
      gender: GenderType;
      activityLevel: number;
      goal: "cutting" | "maintenance" | "bulking";
      target: number;
    } | null;
    consumed: number;
    foodLogs: Array<{
      id: number;
      namaMenu: string;
      porsi: number;
      totalKalori: number;
      harga: number;
      warnaKategori: string;
    }>;
    foodMaster: Array<{
      id: string;
      namaMenu: string;
      kategori: string;
      kalori: number;
    }>;
    recommendations: MealSuggestion[];
    recentMeals: Array<{
      foodMasterId: string | null;
      namaMenu: string;
      unitCalories: number;
      lastPrice: number;
      count: number;
    }>;
  };
  finances: {
    saldo: number;
    totalIn: number;
    totalOut: number;
    plan: FinancialPlanSummary;
    bills: Array<{
      id: number;
      title: string;
      amount: number;
      dueDay: number;
      isRecurring: boolean;
      isPaidThisMonth: boolean;
    }>;
    history: Array<{
      id: number;
      jenis: string;
      category: string;
      nominal: number;
      keterangan: string;
      tanggal: string;
      foodLogId: number | null;
    }>;
    chartSeries: Array<{
      date: string;
      label: string;
      amount: number;
    }>;
  };
  todos: Array<{
    id: number;
    task: string;
    isDone: boolean;
  }>;
  careRequests: Array<{
    id: number;
    type: string;
    title: string;
    note: string | null;
    amount: number | null;
    status: string;
    parentNote: string | null;
    createdAt: string;
  }>;
  activeSos: {
    id: number;
    reason: string;
    triggeredAt: string;
  } | null;
  cyclePrediction:
    | { hasData: false }
    | {
        hasData: true;
        loggedToday: boolean;
        lastCycle: string;
        nextStart: string;
        nextEnd: string;
      }
    | null;
}
