import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { kosBills, transactions } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { getTodayDateString } from "@/lib/health";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { getCurrentMonthKey } from "@/lib/student-data";

export async function POST(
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

  const monthKey = getCurrentMonthKey();
  const today = getTodayDateString();

  const outcome = await db.transaction(async (tx) => {
    const [bill] = await tx
      .select()
      .from(kosBills)
      .where(and(eq(kosBills.id, billId), eq(kosBills.userId, session.userId)))
      .limit(1);

    if (!bill) return { status: "not_found" as const };
    if (bill.paidMonth === monthKey) return { status: "already_paid" as const };

    const [trx] = await tx
      .insert(transactions)
      .values({
        userId: session.userId,
        jenis: "pengeluaran",
        category: "kos_tagihan",
        nominal: bill.amount,
        keterangan: `Tagihan: ${bill.title}`,
        tanggal: today,
      })
      .returning();

    const [updatedBill] = await tx
      .update(kosBills)
      .set({ paidMonth: monthKey, transactionId: trx.id })
      .where(eq(kosBills.id, bill.id))
      .returning();

    return { status: "ok" as const, bill: updatedBill, transaction: trx };
  });

  if (outcome.status === "not_found") {
    return NextResponse.json({ status: "error", message: "Tagihan tidak ditemukan." }, { status: 404 });
  }
  if (outcome.status === "already_paid") {
    return NextResponse.json({ status: "error", message: "Tagihan bulan ini sudah dibayar." }, { status: 400 });
  }

  emitStudentRealtimeEvent(session.userId, "finance_updated");

  return NextResponse.json({
    status: "success",
    bill: outcome.bill,
    transaction: outcome.transaction,
  });
}
