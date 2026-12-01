import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  calorieTargets,
  cycleLogs,
  dailyLogs,
  foodLogs,
  foodMaster,
  sosEvents,
  todos,
  transactions,
  users,
} from "@/db/schema";
import { FOOD_MASTER_SEED } from "@/db/seed-data";
import {
  INDONESIAN_MONTHS,
  getTodayDateString,
  type MoodType,
  type NutritionStatus,
} from "@/lib/health";

export async function ensureFoodMasterSeeded() {
  const existing = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(foodMaster);
  if ((existing[0]?.count ?? 0) === 0) {
    await db
      .insert(foodMaster)
      .values(FOOD_MASTER_SEED)
      .onConflictDoNothing({ target: foodMaster.id });
  }
}

export function getMonthDateRange(year: number, month: number) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { start, end };
}

export async function getFinanceSummary(
  userId: number,
  year: number,
  month: number
) {
  const { start, end } = getMonthDateRange(year, month);

  const monthRows = await db
    .select({
      jenis: transactions.jenis,
      nominal: transactions.nominal,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.tanggal, start),
        lte(transactions.tanggal, end)
      )
    );

  let totalIn = 0;
  let totalOut = 0;
  for (const row of monthRows) {
    if (row.jenis === "pemasukan") totalIn += Number(row.nominal);
    else totalOut += Number(row.nominal);
  }

  const history = await db
    .select({
      id: transactions.id,
      jenis: transactions.jenis,
      nominal: transactions.nominal,
      keterangan: transactions.keterangan,
      tanggal: transactions.tanggal,
      foodLogId: transactions.foodLogId,
    })
    .from(transactions)
    .where(eq(transactions.userId, userId))
    .orderBy(desc(transactions.tanggal), desc(transactions.id))
    .limit(40);

  // 7-day daily expense trend (always ordered chronologically, including 0 days)
  const today = new Date();
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 6);
  const start7 = getTodayDateString(sevenDaysAgo);
  const end7 = getTodayDateString(today);

  const weeklyRows = await db
    .select({
      tanggal: transactions.tanggal,
      nominal: transactions.nominal,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        eq(transactions.jenis, "pengeluaran"),
        gte(transactions.tanggal, start7),
        lte(transactions.tanggal, end7)
      )
    );

  const byDay = new Map<string, number>();
  for (const row of weeklyRows) {
    byDay.set(row.tanggal, (byDay.get(row.tanggal) ?? 0) + Number(row.nominal));
  }

  const chartSeries: Array<{ date: string; label: string; amount: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = getTodayDateString(d);
    const shortLabel = `${d.getDate()} ${INDONESIAN_MONTHS[d.getMonth() + 1].slice(0, 3)}`;
    chartSeries.push({
      date: iso,
      label: shortLabel,
      amount: byDay.get(iso) ?? 0,
    });
  }

  return {
    saldo: totalIn - totalOut,
    totalIn,
    totalOut,
    history,
    chartSeries,
  };
}

export async function getCyclePrediction(userId: number) {
  const [latest] = await db
    .select({ startDate: cycleLogs.startDate })
    .from(cycleLogs)
    .where(eq(cycleLogs.userId, userId))
    .orderBy(desc(cycleLogs.startDate))
    .limit(1);

  if (!latest) {
    return { hasData: false as const };
  }

  const start = new Date(`${latest.startDate}T00:00:00`);
  const nextStart = new Date(start);
  nextStart.setDate(start.getDate() + 28);
  const nextEnd = new Date(nextStart);
  nextEnd.setDate(nextStart.getDate() + 4);

  const fmt = (d: Date) =>
    `${d.getDate()} ${INDONESIAN_MONTHS[d.getMonth() + 1].slice(0, 3)} ${d.getFullYear()}`;

  return {
    hasData: true as const,
    loggedToday: latest.startDate === getTodayDateString(),
    lastCycle: fmt(start),
    nextStart: fmt(nextStart),
    nextEnd: fmt(nextEnd),
  };
}

export async function getStudentBootstrapData(userId: number) {
  await ensureFoodMasterSeeded();

  const [user] = await db
    .select({
      id: users.id,
      nama: users.nama,
      username: users.username,
      gender: users.gender,
      pairingCode: users.pairingCode,
      noSos: users.noSos,
      currentStreak: users.currentStreak,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) return null;

  const today = getTodayDateString();
  const now = new Date();

  const [
    [todayLog],
    [calorieTargetRow],
    todayFoodLogs,
    allFoodMaster,
    financeSummary,
    todoList,
    [activeSos],
    cyclePrediction,
  ] = await Promise.all([
    db
      .select()
      .from(dailyLogs)
      .where(and(eq(dailyLogs.userId, userId), eq(dailyLogs.tanggal, today)))
      .limit(1),
    db
      .select()
      .from(calorieTargets)
      .where(eq(calorieTargets.userId, userId))
      .limit(1),
    db
      .select()
      .from(foodLogs)
      .where(and(eq(foodLogs.userId, userId), eq(foodLogs.tanggal, today)))
      .orderBy(desc(foodLogs.id)),
    db
      .select()
      .from(foodMaster)
      .orderBy(asc(foodMaster.kategori), asc(foodMaster.namaMenu)),
    getFinanceSummary(userId, now.getFullYear(), now.getMonth() + 1),
    db
      .select()
      .from(todos)
      .where(eq(todos.userId, userId))
      .orderBy(asc(todos.isDone), desc(todos.id)),
    db
      .select()
      .from(sosEvents)
      .where(and(eq(sosEvents.userId, userId), eq(sosEvents.status, "active")))
      .orderBy(desc(sosEvents.triggeredAt))
      .limit(1),
    user.gender === "P" ? getCyclePrediction(userId) : Promise.resolve(null),
  ]);

  const consumedCalories = todayFoodLogs.reduce(
    (sum, item) => sum + Number(item.totalKalori),
    0
  );

  return {
    user,
    journal: {
      hasLog: Boolean(todayLog),
      isValidated: todayLog?.isValidated ?? false,
      sleepHours: todayLog?.sleepHours ?? 6,
      mood: (todayLog?.mood as MoodType | undefined) ?? "good",
      nutritionStatus:
        (todayLog?.nutritionStatus as NutritionStatus | undefined) ?? "none",
      stamina: todayLog?.staminaScore ?? 0,
      parentMessage: todayLog?.parentMessage ?? null,
    },
    nutrition: {
      target: calorieTargetRow?.target ?? 2000,
      targetProfile: calorieTargetRow ?? null,
      consumed: Math.round(consumedCalories),
      foodLogs: todayFoodLogs,
      foodMaster: allFoodMaster,
    },
    finances: financeSummary,
    todos: todoList,
    activeSos: activeSos ?? null,
    cyclePrediction,
  };
}
