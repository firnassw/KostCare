import type { GenderType, MoodType } from "@/lib/health";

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
  };
  finances: {
    saldo: number;
    totalIn: number;
    totalOut: number;
    history: Array<{
      id: number;
      jenis: string;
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
