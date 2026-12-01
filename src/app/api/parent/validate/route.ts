import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { dailyLogs, users } from "@/db/schema";
import { getParentSession } from "@/lib/auth";
import { getTodayDateString, getYesterdayDateString } from "@/lib/health";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { validateStreakSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const session = await getParentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = validateStreakSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Pesan tidak valid." },
      { status: 400 }
    );
  }

  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();

  const result = await db.transaction(async (tx) => {
    const [todayLog] = await tx
      .select()
      .from(dailyLogs)
      .where(
        and(
          eq(dailyLogs.userId, session.studentId),
          eq(dailyLogs.tanggal, today),
          eq(dailyLogs.isValidated, false)
        )
      )
      .limit(1);

    if (!todayLog) {
      return { ok: false as const };
    }

    const [student] = await tx
      .select({
        currentStreak: users.currentStreak,
        lastLogDate: users.lastLogDate,
      })
      .from(users)
      .where(eq(users.id, session.studentId))
      .limit(1);

    if (!student) {
      return { ok: false as const };
    }

    let nextStreak = student.currentStreak;
    if (student.lastLogDate === yesterday) {
      nextStreak += 1;
    } else if (student.lastLogDate !== today) {
      nextStreak = 1;
    }

    await tx
      .update(users)
      .set({ currentStreak: nextStreak, lastLogDate: today })
      .where(eq(users.id, session.studentId));

    await tx
      .update(dailyLogs)
      .set({ isValidated: true, parentMessage: parsed.data.message })
      .where(eq(dailyLogs.id, todayLog.id));

    return { ok: true as const, newStreak: nextStreak };
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        status: "error",
        message: "Jurnal hari ini sudah divalidasi atau belum diisi oleh anak.",
      },
      { status: 400 }
    );
  }

  emitStudentRealtimeEvent(session.studentId, "journal_validated", {
    newStreak: result.newStreak,
    parentMessage: parsed.data.message,
  });

  return NextResponse.json({
    status: "success",
    newStreak: result.newStreak,
  });
}
