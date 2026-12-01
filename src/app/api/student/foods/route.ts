import { NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { calorieTargets, foodLogs, foodMaster, transactions } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { determineFoodColorCategory, getTodayDateString } from "@/lib/health";
import { ensureFoodMasterSeeded } from "@/lib/student-data";
import { submitFoodSchema } from "@/lib/validators";

export async function GET() {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ status: "error", message: "Unauthorized" }, { status: 401 });
  }

  await ensureFoodMasterSeeded();
  const today = getTodayDateString();

  const [master, logs, [targetRow]] = await Promise.all([
    db
      .select()
      .from(foodMaster)
      .orderBy(asc(foodMaster.kategori), asc(foodMaster.namaMenu)),
    db
      .select()
      .from(foodLogs)
      .where(and(eq(foodLogs.userId, session.userId), eq(foodLogs.tanggal, today)))
      .orderBy(desc(foodLogs.id)),
    db
      .select({ target: calorieTargets.target })
      .from(calorieTargets)
      .where(eq(calorieTargets.userId, session.userId))
      .limit(1),
  ]);

  const consumed = Math.round(
    logs.reduce((sum, item) => sum + Number(item.totalKalori), 0)
  );

  return NextResponse.json({
    status: "success",
    foodMaster: master,
    foodLogs: logs,
    consumed,
    target: targetRow?.target ?? 2000,
  });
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

  const parsed = submitFoodSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { status: "error", message: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const { foodMasterId, porsi, harga } = parsed.data;
  await ensureFoodMasterSeeded();

  const [item] = await db
    .select()
    .from(foodMaster)
    .where(eq(foodMaster.id, foodMasterId))
    .limit(1);

  if (!item) {
    return NextResponse.json(
      { status: "error", message: "Menu makanan tidak ditemukan di database." },
      { status: 404 }
    );
  }

  const totalKalori = Math.round(item.kalori * porsi);
  const warnaKategori = determineFoodColorCategory(totalKalori);
  const today = getTodayDateString();

  const created = await db.transaction(async (tx) => {
    const [foodLog] = await tx
      .insert(foodLogs)
      .values({
        userId: session.userId,
        foodMasterId: item.id,
        namaMenu: item.namaMenu,
        porsi,
        totalKalori,
        harga,
        warnaKategori,
        tanggal: today,
      })
      .returning();

    if (harga > 0) {
      await tx.insert(transactions).values({
        userId: session.userId,
        foodLogId: foodLog.id,
        jenis: "pengeluaran",
        nominal: harga,
        keterangan: `Makan: ${item.namaMenu}`,
        tanggal: today,
      });
    }

    return foodLog;
  });

  return NextResponse.json({ status: "success", foodLog: created }, { status: 201 });
}
