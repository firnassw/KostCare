import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { cycleLogs, users } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { getTodayDateString } from "@/lib/health";
import { getCyclePrediction } from "@/lib/student-data";

export async function GET() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const prediction = await getCyclePrediction(session.userId);
  return NextResponse.json({ status: "success", prediction });
}

export async function POST() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const [user] = await db
    .select({ gender: users.gender })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  if (!user || user.gender !== "P") {
    return NextResponse.json(
      { status: "error", message: "Fitur ini hanya aktif untuk profil mahasiswi." },
      { status: 403 }
    );
  }

  const today = getTodayDateString();
  await db
    .insert(cycleLogs)
    .values({
      userId: session.userId,
      startDate: today,
    })
    .onConflictDoNothing({ target: [cycleLogs.userId, cycleLogs.startDate] });

  const prediction = await getCyclePrediction(session.userId);
  return NextResponse.json({
    status: "success",
    message: "Siklus dicatat secara privat.",
    prediction,
  });
}
