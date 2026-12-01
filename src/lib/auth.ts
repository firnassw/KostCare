import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

const STUDENT_COOKIE = "koscare_student_session";
const PARENT_COOKIE = "koscare_parent_session";

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ?? "koscare-dev-secret-change-in-production-min-32";
  return new TextEncoder().encode(secret);
}

export interface StudentSessionPayload {
  role: "mahasiswa";
  userId: number;
}

export interface ParentSessionPayload {
  role: "orang_tua";
  studentId: number;
  pairingCode: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** Generate an 8-char unambiguous pairing code like KOS-A7B9C2D4. */
export function generatePairingCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(8);
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return `KOS-${code}`;
}

async function signToken(
  payload: Record<string, unknown>,
  expiresIn: string
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecretKey());
}

async function verifyToken<T>(token: string): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as T;
  } catch {
    return null;
  }
}

export async function setStudentSessionCookie(
  userId: number,
  remember = true
): Promise<void> {
  const token = await signToken(
    { role: "mahasiswa", userId },
    remember ? "30d" : "1d"
  );
  const store = await cookies();
  store.set(STUDENT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: remember ? 60 * 60 * 24 * 30 : undefined,
  });
}

export async function clearStudentSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(STUDENT_COOKIE);
}

export async function getStudentSession(): Promise<StudentSessionPayload | null> {
  const store = await cookies();
  const raw = store.get(STUDENT_COOKIE)?.value;
  if (!raw) return null;
  const parsed = await verifyToken<StudentSessionPayload>(raw);
  if (!parsed || parsed.role !== "mahasiswa" || typeof parsed.userId !== "number") {
    return null;
  }
  return parsed;
}

export async function setParentSessionCookie(
  studentId: number,
  pairingCode: string,
  remember = true
): Promise<void> {
  const token = await signToken(
    { role: "orang_tua", studentId, pairingCode },
    remember ? "30d" : "1d"
  );
  const store = await cookies();
  store.set(PARENT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: remember ? 60 * 60 * 24 * 30 : undefined,
  });
}

export async function clearParentSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(PARENT_COOKIE);
}

export async function getParentSession(): Promise<ParentSessionPayload | null> {
  const store = await cookies();
  const raw = store.get(PARENT_COOKIE)?.value;
  if (!raw) return null;
  const parsed = await verifyToken<ParentSessionPayload>(raw);
  if (
    !parsed ||
    parsed.role !== "orang_tua" ||
    typeof parsed.studentId !== "number" ||
    typeof parsed.pairingCode !== "string"
  ) {
    return null;
  }
  return parsed;
}
