import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { sosEvents } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { sosTriggerSchema } from "@/lib/validators";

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

  const parsed = sosTriggerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Alasan SOS wajib diisi." },
      { status: 400 }
    );
  }

  const existingActive = await db
    .select()
    .from(sosEvents)
    .where(and(eq(sosEvents.userId, session.userId), eq(sosEvents.status, "active")))
    .limit(1);

  if (existingActive.length > 0) {
    return NextResponse.json({
      status: "success",
      sos: existingActive[0],
      alreadyActive: true,
    });
  }

  const [created] = await db
    .insert(sosEvents)
    .values({
      userId: session.userId,
      status: "active",
      reason: parsed.data.reason,
    })
    .returning();

  emitStudentRealtimeEvent(session.userId, "sos_triggered", {
    reason: created.reason,
    triggeredAt: created.triggeredAt.toISOString(),
  });

  return NextResponse.json({ status: "success", sos: created }, { status: 201 });
}
