import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { todos } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { todoToggleSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const todoId = Number(id);
  if (!Number.isInteger(todoId) || todoId <= 0) {
    return NextResponse.json({ status: "error", message: "ID tidak valid." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: "error", message: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = todoToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ status: "error", message: "Input tidak valid." }, { status: 400 });
  }

  const updated = await db
    .update(todos)
    .set({ isDone: parsed.data.isDone })
    .where(and(eq(todos.id, todoId), eq(todos.userId, session.userId)))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json({ status: "error", message: "Tugas tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ status: "success", todo: updated[0] });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const todoId = Number(id);
  if (!Number.isInteger(todoId) || todoId <= 0) {
    return NextResponse.json({ status: "error", message: "ID tidak valid." }, { status: 400 });
  }

  const deleted = await db
    .delete(todos)
    .where(and(eq(todos.id, todoId), eq(todos.userId, session.userId)))
    .returning({ id: todos.id });

  if (deleted.length === 0) {
    return NextResponse.json({ status: "error", message: "Tugas tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ status: "success" });
}
