import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { todos } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { todoCreateSchema } from "@/lib/validators";

export async function GET() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const items = await db
    .select()
    .from(todos)
    .where(eq(todos.userId, session.userId))
    .orderBy(asc(todos.isDone), desc(todos.id));

  return NextResponse.json({ status: "success", todos: items });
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

  const parsed = todoCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(todos)
    .values({
      userId: session.userId,
      task: parsed.data.task,
    })
    .returning();

  return NextResponse.json({ status: "success", todo: created }, { status: 201 });
}
