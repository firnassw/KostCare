import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { calorieTargets, dailyLogs, foodLogs } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import {
  calculateStaminaScore,
  deriveNutritionStatus,
  getTodayDateString,
} from "@/lib/health";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { submitJournalSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: "error", message: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = submitJournalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { sleepHours, mood } = parsed.data;
  const today = getTodayDateString();

  const [targetRow] = await db
    .select({ target: calorieTargets.target })
    .from(calorieTargets)
    .where(eq(calorieTargets.userId, session.userId))
    .limit(1);

  const todayFoods = await db
    .select({ totalKalori: foodLogs.totalKalori })
    .from(foodLogs)
    .where(and(eq(foodLogs.userId, session.userId), eq(foodLogs.tanggal, today)));

  const consumed = todayFoods.reduce((sum, f) => sum + Number(f.totalKalori), 0);
  const nutritionStatus = deriveNutritionStatus(consumed, targetRow?.target ?? 2000);
  const staminaScore = calculateStaminaScore(sleepHours, nutritionStatus, mood);

  const [saved] = await db
    .insert(dailyLogs)
    .values({
      userId: session.userId,
      tanggal: today,
      sleepHours,
      nutritionStatus,
      mood,
      staminaScore,
      isValidated: false,
      parentMessage: null,
    })
    .onConflictDoUpdate({
      target: [dailyLogs.userId, dailyLogs.tanggal],
      set: {
        sleepHours,
        nutritionStatus,
        mood,
        staminaScore,
        isValidated: false,
        parentMessage: null,
      },
    })
    .returning();

  emitStudentRealtimeEvent(session.userId, "journal_submitted", {
    tanggal: today,
    staminaScore,
  });

  return NextResponse.json({
    status: "success",
    message: "Jurnal berhasil disimpan!",
    journal: {
      hasLog: true,
      isValidated: saved.isValidated,
      sleepHours: saved.sleepHours,
      mood: saved.mood,
      nutritionStatus: saved.nutritionStatus,
      stamina: saved.staminaScore,
      parentMessage: saved.parentMessage,
    },
  });
}
