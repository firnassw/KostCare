import { describe, expect, it } from "vitest";
import { FOOD_MASTER_SEED } from "@/db/seed-data";
import { estimateFoodCalories } from "./calorie-estimator";
import {
  computeFinancialPlan,
  evaluateParentHealthSignals,
  recommendMeals,
} from "./insights";

describe("KosCare active insights & decision engine", () => {
  it("computes Safe-to-Spend after subtracting unpaid kos bills", () => {
    const fixedDate = new Date("2026-12-11T10:00:00"); // 21 days left in Dec
    const plan = computeFinancialPlan({
      saldo: 1_550_000,
      totalIn: 1_800_000,
      monthTransactions: [
        { jenis: "pengeluaran", category: "makan", nominal: 40_000, tanggal: "2026-12-10" },
        { jenis: "pengeluaran", category: "makan", nominal: 30_000, tanggal: "2026-12-11" },
      ],
      unpaidBills: [{ amount: 500_000 }],
      now: fixedDate,
    });

    expect(plan.remainingDaysInMonth).toBe(21);
    expect(plan.availableAfterBills).toBe(1_050_000);
    expect(plan.dailySafeLimit).toBe(50_000);
    expect(plan.spentToday).toBe(30_000);
    expect(plan.remainingToday).toBe(20_000);
    expect(plan.budgetHealth).toBe("safe");
  });

  it("reports critical health when unpaid bills exceed balance", () => {
    const fixedDate = new Date("2026-12-20T10:00:00");
    const plan = computeFinancialPlan({
      saldo: 300_000,
      totalIn: 1_000_000,
      monthTransactions: [],
      unpaidBills: [{ amount: 500_000 }],
      now: fixedDate,
    });
    expect(plan.availableAfterBills).toBe(-200_000);
    expect(plan.dailySafeLimit).toBe(0);
    expect(plan.budgetHealth).toBe("critical");
  });

  it("reports no_income honestly when user has not logged income yet", () => {
    const plan = computeFinancialPlan({
      saldo: 0,
      totalIn: 0,
      monthTransactions: [],
      unpaidBills: [],
      now: new Date("2026-12-05T10:00:00"),
    });
    expect(plan.budgetHealth).toBe("no_income");
  });

  it("recommends balanced meals when calories remain and light options when full", () => {
    const normalRecs = recommendMeals({
      foodMaster: FOOD_MASTER_SEED,
      remainingCalories: 550,
      remainingBudgetToday: 15_000,
      hasIncomeBudget: true,
    });
    expect(normalRecs.length).toBe(3);

    const lightRecs = recommendMeals({
      foodMaster: FOOD_MASTER_SEED,
      remainingCalories: -50,
      remainingBudgetToday: 50_000,
      hasIncomeBudget: true,
    });
    expect(lightRecs.every((r) => r.kalori <= 120)).toBe(true);
  });

  it("flags parent warning/alert when mood or finances are bad even if sleep >= 6h", () => {
    const res = evaluateParentHealthSignals({
      nama: "Budi",
      gender: "L",
      recentLogs: [
        { tanggal: "2026-12-01", sleepHours: 7, mood: "stressed", nutritionStatus: "low" },
        { tanggal: "2026-11-30", sleepHours: 7, mood: "stressed", nutritionStatus: "low" },
      ],
      daysSinceLastCycleStart: null,
      availableAfterBills: -100_000,
      hasIncomeThisMonth: true,
      openRequestsCount: 1,
      upcomingUnpaidBillsCount: 1,
      avgDailyCaloriesRecent: 700,
      calorieTarget: 2000,
    });

    expect(res.colorCode).toBe("red");
    expect(res.signals.some((s) => s.area === "mood" && s.level === "alert")).toBe(true);
    expect(res.signals.some((s) => s.area === "keuangan" && s.level === "alert")).toBe(true);
    expect(res.signals.some((s) => s.area === "nutrisi" && s.level === "alert")).toBe(true);
  });

  it("estimates Indonesian meal calories automatically without manual calorie input", () => {
    expect(estimateFoodCalories("Nasi Padang Rendang", "heavy").calories).toBe(650);
    expect(estimateFoodCalories("Es Kopi Susu Gula Aren", "drink").calories).toBe(180);
    expect(estimateFoodCalories("Air Mineral", "drink").calories).toBe(0);
    expect(estimateFoodCalories("Makanan Misteri", "snack").calories).toBe(180);
  });
});
