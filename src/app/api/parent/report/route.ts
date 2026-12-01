import { NextResponse } from "next/server";
import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { dailyLogs, foodLogs, transactions } from "@/db/schema";
import { getParentSession, getStudentSession } from "@/lib/auth";
import { INDONESIAN_MONTHS, MOOD_LABELS } from "@/lib/health";
import { getMonthDateRange } from "@/lib/student-data";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roleHint = searchParams.get("role");

  let targetUserId: number | null = null;
  if (roleHint === "orang_tua") {
    const parent = await getParentSession();
    targetUserId = parent?.studentId ?? null;
  } else if (roleHint === "mahasiswa") {
    const student = await getStudentSession();
    targetUserId = student?.userId ?? null;
  } else {
    const parent = await getParentSession();
    const student = await getStudentSession();
    targetUserId = parent?.studentId ?? student?.userId ?? null;
  }

  if (!targetUserId) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const month = Number(searchParams.get("month") ?? now.getMonth() + 1);
  const year = Number(searchParams.get("year") ?? now.getFullYear());

  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100
  ) {
    return NextResponse.json({ status: "error", message: "Bulan atau tahun tidak valid." }, { status: 400 });
  }

  const { start, end } = getMonthDateRange(year, month);

  const [expenseRows, logRows, foodRows] = await Promise.all([
    db
      .select({ nominal: transactions.nominal })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, targetUserId),
          eq(transactions.jenis, "pengeluaran"),
          gte(transactions.tanggal, start),
          lte(transactions.tanggal, end)
        )
      ),
    db
      .select({
        sleepHours: dailyLogs.sleepHours,
        mood: dailyLogs.mood,
      })
      .from(dailyLogs)
      .where(
        and(
          eq(dailyLogs.userId, targetUserId),
          gte(dailyLogs.tanggal, start),
          lte(dailyLogs.tanggal, end)
        )
      ),
    db
      .select({
        tanggal: foodLogs.tanggal,
        totalKalori: foodLogs.totalKalori,
      })
      .from(foodLogs)
      .where(
        and(
          eq(foodLogs.userId, targetUserId),
          gte(foodLogs.tanggal, start),
          lte(foodLogs.tanggal, end)
        )
      ),
  ]);

  const pengeluaran = expenseRows.reduce((s, r) => s + Number(r.nominal), 0);

  const avgSleep =
    logRows.length > 0
      ? Number(
          (
            logRows.reduce((s, r) => s + r.sleepHours, 0) / logRows.length
          ).toFixed(1)
        )
      : 0;

  // Group calories by day first to compute accurate daily average
  const dailyCaloriesMap = new Map<string, number>();
  for (const row of foodRows) {
    dailyCaloriesMap.set(
      row.tanggal,
      (dailyCaloriesMap.get(row.tanggal) ?? 0) + Number(row.totalKalori)
    );
  }
  const avgKalori =
    dailyCaloriesMap.size > 0
      ? Math.round(
          Array.from(dailyCaloriesMap.values()).reduce((s, v) => s + v, 0) /
            dailyCaloriesMap.size
        )
      : 0;

  let dominantMood = "Belum Ada";
  if (logRows.length > 0) {
    const counts = new Map<string, number>();
    for (const r of logRows) {
      counts.set(r.mood, (counts.get(r.mood) ?? 0) + 1);
    }
    let topMood = "";
    let topCount = -1;
    for (const [m, c] of counts.entries()) {
      if (c > topCount) {
        topMood = m;
        topCount = c;
      }
    }
    dominantMood = MOOD_LABELS[topMood] ?? "Biasa Saja 🙂";
  }

  return NextResponse.json({
    status: "success",
    report: {
      pengeluaran,
      avgKalori,
      avgSleep,
      dominantMood,
      bulan: `${INDONESIAN_MONTHS[month]} ${year}`,
    },
  });
}
