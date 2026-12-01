import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { careRequests } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { createCareRequestSchema } from "@/lib/validators";

export async function GET() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select()
    .from(careRequests)
    .where(eq(careRequests.userId, session.userId))
    .orderBy(desc(careRequests.createdAt), desc(careRequests.id))
    .limit(20);

  return NextResponse.json({ status: "success", requests: rows });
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

  const parsed = createCareRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { type, title, note, amount } = parsed.data;

  const [created] = await db
    .insert(careRequests)
    .values({
      userId: session.userId,
      type,
      title,
      note: note || null,
      amount: amount && amount > 0 ? amount : null,
      status: "open",
    })
    .returning();

  emitStudentRealtimeEvent(session.userId, "care_request_created", {
    id: created.id,
    type: created.type,
    title: created.title,
  });

  return NextResponse.json({ status: "success", request: created }, { status: 201 });
}
