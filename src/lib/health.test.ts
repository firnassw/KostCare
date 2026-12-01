import { describe, expect, it } from "vitest";
import {
  calculateCalorieTarget,
  calculateStaminaScore,
  deriveNutritionStatus,
  evaluateParentStatus,
} from "./health";
import { generatePairingCode } from "./auth";

describe("KosCare health & auth domain logic", () => {
  it("calculates stamina score accurately across sleep, nutrition, and mood", () => {
    expect(calculateStaminaScore(8, "good", "excellent")).toBe(100);
    expect(calculateStaminaScore(6, "low", "tired")).toBe(55);
    expect(calculateStaminaScore(3, "none", "stressed")).toBe(10);
  });

  it("derives nutrition status from consumed vs target calories", () => {
    expect(deriveNutritionStatus(0, 2000)).toBe("none");
    expect(deriveNutritionStatus(500, 2000)).toBe("none");
    expect(deriveNutritionStatus(900, 2000)).toBe("low");
    expect(deriveNutritionStatus(1800, 2000)).toBe("good");
    expect(deriveNutritionStatus(2600, 2000)).toBe("low");
  });

  it("calculates Mifflin-St Jeor BMR/TDEE targets with cutting/bulking adjustments", () => {
    const maint = calculateCalorieTarget({
      bb: 65,
      tb: 170,
      umur: 20,
      gender: "L",
      goal: "maintenance",
    });
    const cut = calculateCalorieTarget({
      bb: 65,
      tb: 170,
      umur: 20,
      gender: "L",
      goal: "cutting",
    });
    const bulk = calculateCalorieTarget({
      bb: 65,
      tb: 170,
      umur: 20,
      gender: "L",
      goal: "bulking",
    });
    expect(cut).toBe(maint - 500);
    expect(bulk).toBe(maint + 500);
  });

  it("masks female cycle details gracefully in parent status", () => {
    const status = evaluateParentStatus({
      nama: "Sinta",
      recentLogs: [{ sleepHours: 8 }],
      gender: "P",
      daysSinceLastCycleStart: 2,
    });
    expect(status.colorCode).toBe("yellow");
    expect(status.desc).not.toContain("menstruasi");
  });

  it("generates 8-character KOS pairing codes", () => {
    const code = generatePairingCode();
    expect(code).toMatch(/^KOS-[A-Z0-9]{8}$/);
  });
});
