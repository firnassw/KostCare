import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { careRequests } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { emitStudentRealtimeEvent } from "@/lib/realtime";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const reqId = Number(id);
  if (!Number.isInteger(reqId) || reqId <= 0) {
    return NextResponse.json({ status: "error", message: "ID tidak valid." }, { status: 400 });
  }

  const deleted = await db
    .delete(careRequests)
    .where(and(eq(careRequests.id, reqId), eq(careRequests.userId, session.userId)))
    .returning({ id: careRequests.id });

  if (deleted.length === 0) {
    return NextResponse.json({ status: "error", message: "Permintaan tidak ditemukan." }, { status: 404 });
  }

  emitStudentRealtimeEvent(session.userId, "care_request_updated");

  return NextResponse.json({ status: "success" });
}
