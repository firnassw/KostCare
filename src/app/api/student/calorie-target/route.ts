import { NextResponse } from "next/server";
import { db } from "@/db";
import { calorieTargets } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { calculateCalorieTarget } from "@/lib/health";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { recomputeTodayJournalStamina } from "@/lib/student-data";
import { calorieTargetSchema } from "@/lib/validators";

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

  const parsed = calorieTargetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { bb, tb, umur, gender, activityLevel, goal } = parsed.data;
  const target = calculateCalorieTarget({ bb, tb, umur, gender, activityLevel, goal });

  const [saved] = await db
    .insert(calorieTargets)
    .values({
      userId: session.userId,
      bb,
      tb,
      umur,
      gender,
      activityLevel,
      goal,
      target,
    })
    .onConflictDoUpdate({
      target: calorieTargets.userId,
      set: { bb, tb, umur, gender, activityLevel, goal, target },
    })
    .returning();

  await recomputeTodayJournalStamina(session.userId);
  emitStudentRealtimeEvent(session.userId, "journal_submitted");

  return NextResponse.json({ status: "success", target: saved.target, profile: saved });
}
