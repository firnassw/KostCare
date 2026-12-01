import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { transactions } from "@/db/schema";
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
  const trxId = Number(id);
  if (!Number.isInteger(trxId) || trxId <= 0) {
    return NextResponse.json({ status: "error", message: "ID transaksi tidak valid." }, { status: 400 });
  }

  const deleted = await db
    .delete(transactions)
    .where(and(eq(transactions.id, trxId), eq(transactions.userId, session.userId)))
    .returning({ id: transactions.id });

  if (deleted.length === 0) {
    return NextResponse.json({ status: "error", message: "Transaksi tidak ditemukan." }, { status: 404 });
  }

  emitStudentRealtimeEvent(session.userId, "finance_updated");

  return NextResponse.json({ status: "success" });
}
