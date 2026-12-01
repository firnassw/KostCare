import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { kosBills } from "@/db/schema";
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
  const billId = Number(id);
  if (!Number.isInteger(billId) || billId <= 0) {
    return NextResponse.json({ status: "error", message: "ID tagihan tidak valid." }, { status: 400 });
  }

  const deleted = await db
    .delete(kosBills)
    .where(and(eq(kosBills.id, billId), eq(kosBills.userId, session.userId)))
    .returning({ id: kosBills.id });

  if (deleted.length === 0) {
    return NextResponse.json({ status: "error", message: "Tagihan tidak ditemukan." }, { status: 404 });
  }

  emitStudentRealtimeEvent(session.userId, "finance_updated");

  return NextResponse.json({ status: "success" });
}
