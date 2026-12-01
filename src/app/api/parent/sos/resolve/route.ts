import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { sosEvents } from "@/db/schema";
import { getParentSession } from "@/lib/auth";
import { emitStudentRealtimeEvent } from "@/lib/realtime";

export async function POST() {
  const session = await getParentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  await db
    .update(sosEvents)
    .set({ status: "resolved", resolvedAt: new Date() })
    .where(and(eq(sosEvents.userId, session.studentId), eq(sosEvents.status, "active")));

  emitStudentRealtimeEvent(session.studentId, "sos_resolved", {
    resolvedAt: new Date().toISOString(),
  });

  return NextResponse.json({ status: "success" });
}
