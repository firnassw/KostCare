import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { kosBills } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { getCurrentMonthKey } from "@/lib/student-data";
import { createBillSchema } from "@/lib/validators";

export async function GET() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const monthKey = getCurrentMonthKey();
  const rows = await db
    .select()
    .from(kosBills)
    .where(eq(kosBills.userId, session.userId))
    .orderBy(asc(kosBills.dueDay), asc(kosBills.id));

  return NextResponse.json({
    status: "success",
    bills: rows.map((b) => ({
      ...b,
      isPaidThisMonth: b.paidMonth === monthKey,
    })),
  });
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

  const parsed = createBillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(kosBills)
    .values({
      userId: session.userId,
      title: parsed.data.title,
      amount: parsed.data.amount,
      dueDay: parsed.data.dueDay,
      isRecurring: parsed.data.isRecurring,
    })
    .returning();

  return NextResponse.json({ status: "success", bill: created }, { status: 201 });
}
