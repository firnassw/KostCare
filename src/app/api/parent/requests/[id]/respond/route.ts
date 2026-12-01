import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { careRequests, transactions } from "@/db/schema";
import { getParentSession } from "@/lib/auth";
import { getTodayDateString } from "@/lib/health";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { respondCareRequestSchema } from "@/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getParentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const reqId = Number(id);
  if (!Number.isInteger(reqId) || reqId <= 0) {
    return NextResponse.json({ status: "error", message: "ID permintaan tidak valid." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: "error", message: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = respondCareRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { action, parentNote, amount } = parsed.data;
  const today = getTodayDateString();

  const result = await db.transaction(async (tx) => {
    const [reqRow] = await tx
      .select()
      .from(careRequests)
      .where(
        and(eq(careRequests.id, reqId), eq(careRequests.userId, session.studentId))
      )
      .limit(1);

    if (!reqRow) return { ok: false as const, reason: "not_found" as const };

    let transactionId: number | null = reqRow.transactionId;
    const transferAmount =
      action === "fulfill" && reqRow.type === "kiriman"
        ? Number(amount ?? reqRow.amount ?? 0)
        : 0;

    if (transferAmount > 0 && !transactionId) {
      const [trx] = await tx
        .insert(transactions)
        .values({
          userId: session.studentId,
          jenis: "pemasukan",
          category: "kiriman",
          nominal: transferAmount,
          keterangan: `Kiriman Ortu: ${reqRow.title}`,
          tanggal: today,
        })
        .returning();
      transactionId = trx.id;
    }

    const [updated] = await tx
      .update(careRequests)
      .set({
        status: action === "fulfill" ? "fulfilled" : "dismissed",
        parentNote: parentNote || null,
        transactionId,
        resolvedAt: new Date(),
      })
      .where(eq(careRequests.id, reqRow.id))
      .returning();

    return { ok: true as const, request: updated, recordedTransfer: transferAmount > 0 };
  });

  if (!result.ok) {
    return NextResponse.json(
      { status: "error", message: "Permintaan tidak ditemukan." },
      { status: 404 }
    );
  }

  emitStudentRealtimeEvent(session.studentId, "care_request_updated", {
    id: result.request.id,
    status: result.request.status,
  });
  if (result.recordedTransfer) {
    emitStudentRealtimeEvent(session.studentId, "finance_updated");
  }

  return NextResponse.json({
    status: "success",
    request: result.request,
    recordedTransfer: result.recordedTransfer,
  });
}
