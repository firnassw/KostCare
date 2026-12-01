import { NextResponse } from "next/server";
import { clearParentSessionCookie, clearStudentSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  let role: string | undefined;
  try {
    const body = (await request.json()) as { role?: string };
    role = body?.role;
  } catch {
    // clear both if no body provided
  }

  if (role === "mahasiswa") {
    await clearStudentSessionCookie();
  } else if (role === "orang_tua") {
    await clearParentSessionCookie();
  } else {
    await clearStudentSessionCookie();
    await clearParentSessionCookie();
  }

  return NextResponse.json({ status: "success" });
}
