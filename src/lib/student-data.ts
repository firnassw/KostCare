import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  calorieTargets,
  careRequests,
  cycleLogs,
  dailyLogs,
  foodLogs,
  foodMaster,
  kosBills,
  sosEvents,
  todos,
  transactions,
  users,
} from "@/db/schema";
import { FOOD_MASTER_SEED } from "@/db/seed-data";
import {
  INDONESIAN_MONTHS,
  calculateStaminaScore,
  deriveNutritionStatus,
  getTodayDateString,
  type MoodType,
  type NutritionStatus,
} from "@/lib/health";
import { computeFinancialPlan, recommendMeals } from "@/lib/insights";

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

export function getCurrentMonthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Recompute today's nutritionStatus and staminaScore in daily_logs
 * whenever food logs or calorie targets change.
 */
export async function recomputeTodayJournalStamina(
  userId: number,
  executor: typeof db = db
): Promise<void> {
  const today = getTodayDateString();
  const [todayLog] = await executor
    .select()
    .from(dailyLogs)
    .where(and(eq(dailyLogs.userId, userId), eq(dailyLogs.tanggal, today)))
    .limit(1);

  if (!todayLog) return;

  const [[targetRow], todayFoods] = await Promise.all([
    executor
      .select({ target: calorieTargets.target })
      .from(calorieTargets)
      .where(eq(calorieTargets.userId, userId))
      .limit(1),
    executor
      .select({ totalKalori: foodLogs.totalKalori })
      .from(foodLogs)
      .where(and(eq(foodLogs.userId, userId), eq(foodLogs.tanggal, today))),
  ]);

  const consumed = todayFoods.reduce((s, f) => s + Number(f.totalKalori), 0);
  const nutritionStatus = deriveNutritionStatus(
    consumed,
    targetRow?.target ?? 2000
  );
  const staminaScore = calculateStaminaScore(
    todayLog.sleepHours,
    nutritionStatus,
    todayLog.mood as MoodType
  );

  await executor
    .update(dailyLogs)
    .set({ nutritionStatus, staminaScore })
    .where(eq(dailyLogs.id, todayLog.id));
}

export async function getFinanceSummary(
  userId: number,
  year: number,
  month: number
) {
  const { start, end } = getMonthDateRange(year, month);
  const monthKey = `${year}-${String(month).padStart(2, "0")}`;

  const [monthRows, billsRows] = await Promise.all([
    db
      .select({
        jenis: transactions.jenis,
        category: transactions.category,
        nominal: transactions.nominal,
        tanggal: transactions.tanggal,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.tanggal, start),
          lte(transactions.tanggal, end)
        )
      ),
    db
      .select()
      .from(kosBills)
      .where(eq(kosBills.userId, userId))
      .orderBy(asc(kosBills.dueDay), asc(kosBills.id)),
  ]);

  let totalIn = 0;
  let totalOut = 0;
  for (const row of monthRows) {
    if (row.jenis === "pemasukan") totalIn += Number(row.nominal);
    else totalOut += Number(row.nominal);
  }
  const saldo = totalIn - totalOut;

  const unpaidBills = billsRows.filter((b) => b.paidMonth !== monthKey);
  const plan = computeFinancialPlan({
    saldo,
    totalIn,
    monthTransactions: monthRows,
    unpaidBills,
  });

  const history = await db
    .select({
      id: transactions.id,
      jenis: transactions.jenis,
      category: transactions.category,
      nominal: transactions.nominal,
      keterangan: transactions.keterangan,
      tanggal: transactions.tanggal,
      foodLogId: transactions.foodLogId,
    })
    .from(transactions)
    .where(eq(transactions.userId, userId))
    .orderBy(desc(transactions.tanggal), desc(transactions.id))
    .limit(40);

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
    saldo,
    totalIn,
    totalOut,
    plan,
    bills: billsRows.map((b) => ({
      ...b,
      isPaidThisMonth: b.paidMonth === monthKey,
    })),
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
    recentFoodHistory,
    allFoodMaster,
    financeSummary,
    todoList,
    requestsList,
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
      .select({
        foodMasterId: foodLogs.foodMasterId,
        namaMenu: foodLogs.namaMenu,
        porsi: foodLogs.porsi,
        totalKalori: foodLogs.totalKalori,
        harga: foodLogs.harga,
      })
      .from(foodLogs)
      .where(eq(foodLogs.userId, userId))
      .orderBy(desc(foodLogs.id))
      .limit(40),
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
      .from(careRequests)
      .where(eq(careRequests.userId, userId))
      .orderBy(desc(careRequests.createdAt), desc(careRequests.id))
      .limit(15),
    db
      .select()
      .from(sosEvents)
      .where(and(eq(sosEvents.userId, userId), eq(sosEvents.status, "active")))
      .orderBy(desc(sosEvents.triggeredAt))
      .limit(1),
    user.gender === "P" ? getCyclePrediction(userId) : Promise.resolve(null),
  ]);

  const recentMealsMap = new Map<
    string,
    {
      foodMasterId: string | null;
      namaMenu: string;
      unitCalories: number;
      lastPrice: number;
      count: number;
    }
  >();
  for (const row of recentFoodHistory) {
    const existing = recentMealsMap.get(row.namaMenu);
    const unitCal =
      row.porsi > 0 ? Math.round(Number(row.totalKalori) / Number(row.porsi)) : Math.round(Number(row.totalKalori));
    if (existing) {
      existing.count += 1;
    } else {
      recentMealsMap.set(row.namaMenu, {
        foodMasterId: row.foodMasterId,
        namaMenu: row.namaMenu,
        unitCalories: unitCal,
        lastPrice: Number(row.harga || 0),
        count: 1,
      });
    }
  }
  const recentMeals = Array.from(recentMealsMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const consumedCalories = Math.round(
    todayFoodLogs.reduce((sum, item) => sum + Number(item.totalKalori), 0)
  );
  const calorieTarget = calorieTargetRow?.target ?? 2000;
  const recommendations = recommendMeals({
    foodMaster: allFoodMaster,
    remainingCalories: calorieTarget - consumedCalories,
    remainingBudgetToday: financeSummary.plan.remainingToday,
    hasIncomeBudget: financeSummary.totalIn > 0,
  });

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
      target: calorieTarget,
      targetProfile: calorieTargetRow ?? null,
      consumed: consumedCalories,
      foodLogs: todayFoodLogs,
      foodMaster: allFoodMaster,
      recommendations,
      recentMeals,
    },
    finances: financeSummary,
    todos: todoList,
    careRequests: requestsList,
    activeSos: activeSos ?? null,
    cyclePrediction,
  };
}
