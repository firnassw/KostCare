import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { chats } from "@/db/schema";
import { getParentSession, getStudentSession } from "@/lib/auth";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import { sendChatSchema } from "@/lib/validators";

async function resolveChatIdentity(roleHint: string | null) {
  if (roleHint === "orang_tua") {
    const parent = await getParentSession();
    if (!parent) return null;
    return { studentId: parent.studentId, senderRole: "orang_tua" as const };
  }
  if (roleHint === "mahasiswa") {
    const student = await getStudentSession();
    if (!student) return null;
    return { studentId: student.userId, senderRole: "mahasiswa" as const };
  }
  const student = await getStudentSession();
  if (student) {
    return { studentId: student.userId, senderRole: "mahasiswa" as const };
  }
  const parent = await getParentSession();
  if (parent) {
    return { studentId: parent.studentId, senderRole: "orang_tua" as const };
  }
  return null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const identity = await resolveChatIdentity(searchParams.get("role"));
  if (!identity) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select({
      id: chats.id,
      senderRole: chats.senderRole,
      message: chats.message,
      createdAt: chats.createdAt,
    })
    .from(chats)
    .where(eq(chats.userId, identity.studentId))
    .orderBy(asc(chats.createdAt), asc(chats.id));

  const messages = rows.map((row) => ({
    id: row.id,
    senderRole: row.senderRole,
    message: row.message,
    jam: row.createdAt.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
  }));

  return NextResponse.json({ status: "success", messages });
}

export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const identity = await resolveChatIdentity(searchParams.get("role"));
  if (!identity) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: "error", message: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = sendChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Pesan tidak valid." },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(chats)
    .values({
      userId: identity.studentId,
      senderRole: identity.senderRole,
      message: parsed.data.message,
    })
    .returning();

  const formatted = {
    id: created.id,
    senderRole: created.senderRole,
    message: created.message,
    jam: created.createdAt.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
  };

  emitStudentRealtimeEvent(identity.studentId, "chat_message", formatted);

  return NextResponse.json({ status: "success", message: formatted }, { status: 201 });
}
