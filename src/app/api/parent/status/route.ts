import { NextResponse } from "next/server";
import { and, desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { cycleLogs, dailyLogs, sosEvents, transactions, users } from "@/db/schema";
import { getParentSession } from "@/lib/auth";
import {
  INDONESIAN_MONTHS,
  evaluateParentStatus,
  getTodayDateString,
  type GenderType,
} from "@/lib/health";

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

  const today = getTodayDateString();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const start7 = getTodayDateString(sevenDaysAgo);

  const [recent7Logs, [todayLog], [activeSos], [latestCycle], weeklyExpenses] =
    await Promise.all([
      db
        .select({
          tanggal: dailyLogs.tanggal,
          sleepHours: dailyLogs.sleepHours,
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
    ]);

  let daysSinceLastCycleStart: number | null = null;
  if (latestCycle?.startDate) {
    const startMs = new Date(`${latestCycle.startDate}T00:00:00`).getTime();
    daysSinceLastCycleStart = Math.floor((Date.now() - startMs) / 86_400_000);
  }

  const { colorCode, desc: statusDesc } = evaluateParentStatus({
    nama: student.nama,
    recentLogs: recent7Logs.slice(0, 3),
    gender: student.gender as GenderType,
    daysSinceLastCycleStart,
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
      colorCode,
      desc: statusDesc,
      needsValidation: Boolean(todayLog && !todayLog.isValidated),
      trend,
      lastLog: lastLogText,
      financeWeekly,
      emergencyStatus: Boolean(activeSos),
      emergencyReason: activeSos?.reason ?? null,
      noSos: student.noSos ?? "+628000000000",
    },
  });
}
