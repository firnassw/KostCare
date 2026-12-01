import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { setParentSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { pairParentSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`parent-pair:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { status: "error", message: `Terlalu banyak percobaan. Tunggu ${rl.retryAfterSec} detik.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ status: "error", message: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = pairParentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: "Mohon masukkan kode pairing yang valid." },
      { status: 400 }
    );
  }

  const normalizedCode = parsed.data.pairingCode.toUpperCase();

  const [student] = await db
    .select({
      id: users.id,
      nama: users.nama,
      pairingCode: users.pairingCode,
    })
    .from(users)
    .where(and(eq(users.pairingCode, normalizedCode), eq(users.role, "mahasiswa")))
    .limit(1);

  if (!student) {
    return NextResponse.json(
      { status: "error", message: "Kode pairing tidak valid atau tidak ditemukan." },
      { status: 404 }
    );
  }

  await setParentSessionCookie(student.id, student.pairingCode, parsed.data.remember);

  return NextResponse.json({
    status: "success",
    studentName: student.nama,
    pairingCode: student.pairingCode,
  });
}
