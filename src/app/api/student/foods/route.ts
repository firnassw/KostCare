import { NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { calorieTargets, foodLogs, foodMaster, transactions } from "@/db/schema";
import { getStudentSession } from "@/lib/auth";
import { estimateFoodCalories } from "@/lib/calorie-estimator";
import { determineFoodColorCategory, getTodayDateString } from "@/lib/health";
import { emitStudentRealtimeEvent } from "@/lib/realtime";
import {
  ensureFoodMasterSeeded,
  recomputeTodayJournalStamina,
} from "@/lib/student-data";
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

  const { foodMasterId, customName, customCalories, mealKind, porsi, harga } = parsed.data;
  let resolvedMasterId: string | null = null;
  let resolvedName = "";
  let baseCalories = 0;

  if (foodMasterId) {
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
    resolvedMasterId = item.id;
    resolvedName = item.namaMenu;
    baseCalories = item.kalori;
  } else {
    resolvedName = (customName ?? "").trim();
    if (customCalories !== undefined && !Number.isNaN(customCalories)) {
      baseCalories = Number(customCalories);
    } else {
      baseCalories = estimateFoodCalories(resolvedName, mealKind).calories;
    }
  }

  const totalKalori = Math.round(baseCalories * porsi);
  const warnaKategori = determineFoodColorCategory(totalKalori);
  const today = getTodayDateString();

  const created = await db.transaction(async (tx) => {
    const [foodLog] = await tx
      .insert(foodLogs)
      .values({
        userId: session.userId,
        foodMasterId: resolvedMasterId,
        namaMenu: resolvedName,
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
        category: "makan",
        nominal: harga,
        keterangan: `Makan: ${resolvedName}`,
        tanggal: today,
      });
    }

    await recomputeTodayJournalStamina(
      session.userId,
      tx as unknown as typeof db
    );

    return foodLog;
  });

  emitStudentRealtimeEvent(session.userId, "journal_submitted", {
    tanggal: today,
  });
  if (harga > 0) {
    emitStudentRealtimeEvent(session.userId, "finance_updated");
  }

  return NextResponse.json({ status: "success", foodLog: created }, { status: 201 });
}
