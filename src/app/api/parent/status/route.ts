import { NextResponse } from "next/server";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import {
  calorieTargets,
  careRequests,
  cycleLogs,
  dailyLogs,
  foodLogs,
  kosBills,
  sosEvents,
  transactions,
  users,
} from "@/db/schema";
import { getParentSession } from "@/lib/auth";
import {
  INDONESIAN_MONTHS,
  getTodayDateString,
  type GenderType,
} from "@/lib/health";
import { computeFinancialPlan, evaluateParentHealthSignals } from "@/lib/insights";
import { getCurrentMonthKey, getMonthDateRange } from "@/lib/student-data";

export async function GET() {
  const session = await getParentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const [student] = await db
    .select({
      id: users.id,
      nama: users.nama,
      gender: users.gender,
      currentStreak: users.currentStreak,
      noSos: users.noSos,
      pairingCode: users.pairingCode,
    })
    .from(users)
    .where(and(eq(users.id, session.studentId), eq(users.role, "mahasiswa")))
    .limit(1);

  if (!student) {
    return NextResponse.json({ status: "error", message: "Data anak tidak ditemukan." }, { status: 404 });
  }

  const now = new Date();
  const today = getTodayDateString(now);
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  const start7 = getTodayDateString(sevenDaysAgo);

  const monthKey = getCurrentMonthKey(now);
  const { start: monthStart, end: monthEnd } = getMonthDateRange(
    now.getFullYear(),
    now.getMonth() + 1
  );

  const [
    recent7Logs,
    [todayLog],
    [activeSos],
    [latestCycle],
    weeklyExpenses,
    monthTransactions,
    billsRows,
    requestsRows,
    recentFoodRows,
    [targetRow],
  ] = await Promise.all([
    db
      .select({
        tanggal: dailyLogs.tanggal,
        sleepHours: dailyLogs.sleepHours,
        mood: dailyLogs.mood,
        nutritionStatus: dailyLogs.nutritionStatus,
        staminaScore: dailyLogs.staminaScore,
        isValidated: dailyLogs.isValidated,
      })
      .from(dailyLogs)
      .where(eq(dailyLogs.userId, student.id))
      .orderBy(desc(dailyLogs.tanggal))
      .limit(7),
    db
      .select({ isValidated: dailyLogs.isValidated })
      .from(dailyLogs)
      .where(and(eq(dailyLogs.userId, student.id), eq(dailyLogs.tanggal, today)))
      .limit(1),
    db
      .select()
      .from(sosEvents)
      .where(and(eq(sosEvents.userId, student.id), eq(sosEvents.status, "active")))
      .orderBy(desc(sosEvents.triggeredAt))
      .limit(1),
    student.gender === "P"
      ? db
          .select({ startDate: cycleLogs.startDate })
          .from(cycleLogs)
          .where(eq(cycleLogs.userId, student.id))
          .orderBy(desc(cycleLogs.startDate))
          .limit(1)
      : Promise.resolve([]),
    db
      .select({ nominal: transactions.nominal })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, student.id),
          eq(transactions.jenis, "pengeluaran"),
          gte(transactions.tanggal, start7)
        )
      ),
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
          eq(transactions.userId, student.id),
          gte(transactions.tanggal, monthStart),
          lte(transactions.tanggal, monthEnd)
        )
      ),
    db
      .select()
      .from(kosBills)
      .where(eq(kosBills.userId, student.id))
      .orderBy(asc(kosBills.dueDay)),
    db
      .select()
      .from(careRequests)
      .where(eq(careRequests.userId, student.id))
      .orderBy(desc(careRequests.createdAt), desc(careRequests.id))
      .limit(15),
    db
      .select({
        tanggal: foodLogs.tanggal,
        totalKalori: foodLogs.totalKalori,
      })
      .from(foodLogs)
      .where(and(eq(foodLogs.userId, student.id), gte(foodLogs.tanggal, start7))),
    db
      .select({ target: calorieTargets.target })
      .from(calorieTargets)
      .where(eq(calorieTargets.userId, student.id))
      .limit(1),
  ]);

  let daysSinceLastCycleStart: number | null = null;
  if (latestCycle?.startDate) {
    const startMs = new Date(`${latestCycle.startDate}T00:00:00`).getTime();
    daysSinceLastCycleStart = Math.floor((Date.now() - startMs) / 86_400_000);
  }

  let totalIn = 0;
  let totalOut = 0;
  for (const row of monthTransactions) {
    if (row.jenis === "pemasukan") totalIn += Number(row.nominal);
    else totalOut += Number(row.nominal);
  }
  const saldo = totalIn - totalOut;
  const unpaidBills = billsRows.filter((b) => b.paidMonth !== monthKey);
  const financialPlan = computeFinancialPlan({
    saldo,
    totalIn,
    monthTransactions,
    unpaidBills,
    now,
  });

  const currentDay = now.getDate();
  const upcomingUnpaidBillsCount = unpaidBills.filter(
    (b) => b.dueDay - currentDay <= 3
  ).length;

  const openRequestsCount = requestsRows.filter((r) => r.status === "open").length;

  const dailyCalMap = new Map<string, number>();
  for (const f of recentFoodRows) {
    dailyCalMap.set(f.tanggal, (dailyCalMap.get(f.tanggal) ?? 0) + Number(f.totalKalori));
  }
  const avgDailyCaloriesRecent =
    dailyCalMap.size > 0
      ? Math.round(
          Array.from(dailyCalMap.values()).reduce((s, v) => s + v, 0) /
            dailyCalMap.size
        )
      : null;

  const healthAssessment = evaluateParentHealthSignals({
    nama: student.nama,
    gender: student.gender as GenderType,
    recentLogs: recent7Logs,
    daysSinceLastCycleStart,
    availableAfterBills: financialPlan.availableAfterBills,
    hasIncomeThisMonth: totalIn > 0,
    openRequestsCount,
    upcomingUnpaidBillsCount,
    avgDailyCaloriesRecent,
    calorieTarget: targetRow?.target ?? 2000,
  });

  const trend = [...recent7Logs].reverse().map((row) => {
    const d = new Date(`${row.tanggal}T00:00:00`);
    const label = `${d.getDate()} ${INDONESIAN_MONTHS[d.getMonth() + 1].slice(0, 3)}`;
    return {
      tanggal: label,
      score: row.staminaScore,
    };
  });

  let lastLogText = "Belum ada";
  if (recent7Logs[0]?.tanggal) {
    const d = new Date(`${recent7Logs[0].tanggal}T00:00:00`);
    lastLogText = `${d.getDate()} ${INDONESIAN_MONTHS[d.getMonth() + 1]} ${d.getFullYear()}`;
  }

  const financeWeekly = weeklyExpenses.reduce((sum, r) => sum + Number(r.nominal), 0);

  return NextResponse.json({
    status: "success",
    data: {
      studentId: student.id,
      nama: student.nama,
      pairingCode: student.pairingCode,
      currentStreak: student.currentStreak,
      colorCode: healthAssessment.colorCode,
      headline: healthAssessment.headline,
      desc: healthAssessment.desc,
      signals: healthAssessment.signals,
      suggestedAction: healthAssessment.suggestedAction,
      needsValidation: Boolean(todayLog && !todayLog.isValidated),
      trend,
      lastLog: lastLogText,
      financeWeekly,
      financialSummary: {
        saldo,
        availableAfterBills: financialPlan.availableAfterBills,
        dailySafeLimit: financialPlan.dailySafeLimit,
        projectedRunoutLabel: financialPlan.projectedRunoutLabel,
        budgetHealth: financialPlan.budgetHealth,
        unpaidBillsTotal: financialPlan.unpaidBillsTotal,
      },
      careRequests: requestsRows,
      emergencyStatus: Boolean(activeSos),
      emergencyReason: activeSos?.reason ?? null,
      noSos: student.noSos ?? "+628000000000",
    },
  });
}
