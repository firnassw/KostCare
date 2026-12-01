import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getStudentSession, hashPassword } from "@/lib/auth";
import { updateProfileSchema } from "@/lib/validators";

export async function PATCH(request: Request) {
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

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { nama, noSos, password } = parsed.data;
  const updateData: {
    nama: string;
    noSos: string | null;
    passwordHash?: string;
  } = {
    nama,
    noSos: noSos && noSos.length > 0 ? noSos : null,
  };

  if (password && password.length > 0) {
    if (password.length < 6) {
      return NextResponse.json(
        { status: "error", message: "Password baru minimal 6 karakter." },
        { status: 400 }
      );
    }
    updateData.passwordHash = await hashPassword(password);
  }

  const [updated] = await db
    .update(users)
    .set(updateData)
    .where(eq(users.id, session.userId))
    .returning({
      id: users.id,
      nama: users.nama,
      noSos: users.noSos,
    });

  return NextResponse.json({
    status: "success",
    user: updated,
  });
}
