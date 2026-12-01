import { NextResponse } from "next/server";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { getTodayDateString } from "@/lib/health";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { getFinanceSummary } from "@/lib/student-data";
import { addTransactionSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const now = new Date();
  const month = Number(searchParams.get("month") ?? now.getMonth() + 1);
  const year = Number(searchParams.get("year") ?? now.getFullYear());

  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100
  ) {
    return NextResponse.json({ status: "error", message: "Bulan atau tahun tidak valid." }, { status: 400 });
  }

  const summary = await getFinanceSummary(session.userId, year, month);
  return NextResponse.json({ status: "success", ...summary });
}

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

  const parsed = addTransactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { jenis, category, nominal, keterangan } = parsed.data;
  const resolvedCategory =
    jenis === "pemasukan" && category === "lainnya" ? "kiriman" : category;
  const today = getTodayDateString();

  const [created] = await db
    .insert(transactions)
    .values({
      userId: session.userId,
      jenis,
      category: resolvedCategory,
      nominal,
      keterangan,
      tanggal: today,
    })
    .returning();

  emitStudentRealtimeEvent(session.userId, "finance_updated");

  return NextResponse.json({ status: "success", transaction: created }, { status: 201 });
}
