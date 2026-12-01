import { NextResponse } from "next/server";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { getParentSession } from "@/lib/auth";
import { getTodayDateString } from "@/lib/health";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { parentAllowanceSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const session = await getParentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: "error", message: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = parentAllowanceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const today = getTodayDateString();
  const [trx] = await db
    .insert(transactions)
    .values({
      userId: session.studentId,
      jenis: "pemasukan",
      category: "kiriman",
      nominal: parsed.data.amount,
      keterangan: parsed.data.note || "Kiriman uang saku",
      tanggal: today,
    })
    .returning();

  emitStudentRealtimeEvent(session.studentId, "finance_updated", {
    amount: parsed.data.amount,
  });

  return NextResponse.json({ status: "success", transaction: trx }, { status: 201 });
}
