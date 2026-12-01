import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  generatePairingCode,
  hashPassword,
  setStudentSessionCookie,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { status: "error", message: `Terlalu banyak percobaan. Coba lagi dalam ${rl.retryAfterSec} detik.` },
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

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { nama, username, password, gender } = parsed.data;
  const normalizedUsername = username.toLowerCase();

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, normalizedUsername))
    .limit(1);

  if (existing.length > 0) {
    return NextResponse.json(
      { status: "error", message: "Username sudah digunakan!" },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(password);

  // Retry pairing code generation in the rare event of a collision
  let pairingCode = generatePairingCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const clash = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.pairingCode, pairingCode))
      .limit(1);
    if (clash.length === 0) break;
    pairingCode = generatePairingCode();
  }

  const [created] = await db
    .insert(users)
    .values({
      nama,
      username: normalizedUsername,
      passwordHash,
      gender,
      role: "mahasiswa",
      pairingCode,
    })
    .returning({
      id: users.id,
      nama: users.nama,
      username: users.username,
      gender: users.gender,
      pairingCode: users.pairingCode,
      currentStreak: users.currentStreak,
    });

  await setStudentSessionCookie(created.id, true);

  return NextResponse.json(
    {
      status: "success",
      message: "Akun berhasil dibuat!",
      user: created,
    },
    { status: 201 }
  );
}
