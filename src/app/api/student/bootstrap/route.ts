import { NextResponse } from "next/server";
import { getStudentSession } from "@/lib/auth";
import { getStudentBootstrapData } from "@/lib/student-data";

export async function GET() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  const data = await getStudentBootstrapData(session.userId);
  if (!data) {
    return NextResponse.json({ status: "error", message: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ status: "success", data });
}
