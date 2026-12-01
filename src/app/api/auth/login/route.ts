import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { setStudentSessionCookie, verifyPassword } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { status: "error", message: `Terlalu banyak percobaan login. Tunggu ${rl.retryAfterSec} detik.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { status: "error", message: "Format payload tidak valid." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { username, password, remember } = parsed.data;
  const normalizedUsername = username.toLowerCase();

  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.username, normalizedUsername), eq(users.role, "mahasiswa")))
    .limit(1);

  if (!user) {
    return NextResponse.json(
      { status: "error", message: "Username atau password salah!" },
      { status: 401 }
    );
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return NextResponse.json(
      { status: "error", message: "Username atau password salah!" },
      { status: 401 }
    );
  }

  await setStudentSessionCookie(user.id, remember);

  return NextResponse.json({
    status: "success",
    user: {
      id: user.id,
      nama: user.nama,
      username: user.username,
      gender: user.gender,
      pairingCode: user.pairingCode,
      noSos: user.noSos,
      currentStreak: user.currentStreak,
    },
  });
}
