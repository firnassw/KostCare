import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { foodLogs } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { recomputeTodayJournalStamina } from "@/lib/student-data";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const logId = Number(id);
  if (!Number.isInteger(logId) || logId <= 0) {
    return NextResponse.json({ status: "error", message: "ID tidak valid." }, { status: 400 });
  }

  const deleted = await db.transaction(async (tx) => {
    const rows = await tx
      .delete(foodLogs)
      .where(and(eq(foodLogs.id, logId), eq(foodLogs.userId, session.userId)))
      .returning({ id: foodLogs.id, harga: foodLogs.harga });

    if (rows.length > 0) {
      await recomputeTodayJournalStamina(
        session.userId,
        tx as unknown as typeof db
      );
    }

    return rows;
  });

  if (deleted.length === 0) {
    return NextResponse.json(
      { status: "error", message: "Riwayat makanan tidak ditemukan." },
      { status: 404 }
    );
  }

  emitStudentRealtimeEvent(session.userId, "journal_submitted");
  if (deleted[0].harga > 0) {
    emitStudentRealtimeEvent(session.userId, "finance_updated");
  }

  return NextResponse.json({
    status: "success",
    deletedTransaction: deleted[0].harga > 0,
  });
}
