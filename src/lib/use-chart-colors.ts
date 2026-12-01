"use client";

import { useEffect, useState } from "react";
import { useTheme } from "@/components/shared/theme-provider";

export interface ChartColors {
  accent: string;
  grid: string;
  tick: string;
  surface: string;
  border: string;
  text: string;
}

const FALLBACK: ChartColors = {
  accent: "oklch(48% 0.13 160)",
  grid: "oklch(86.5% 0.022 140)",
  tick: "oklch(46% 0.024 165)",
  surface: "oklch(99.2% 0.006 88)",
  border: "oklch(76% 0.025 150)",
  text: "oklch(21% 0.025 170)",
};

/** Recharts needs literal/resolved colors read from computed CSS tokens. */
export function useChartColors(): ChartColors {
  const { theme } = useTheme();
  const [colors, setColors] = useState<ChartColors>(FALLBACK);

  useEffect(() => {
    const s = getComputedStyle(document.documentElement);
    const v = (name: string) => s.getPropertyValue(name).trim();
    setColors({
      accent: v("--color-accent") || FALLBACK.accent,
      grid: v("--color-rule") || FALLBACK.grid,
      tick: v("--color-muted") || FALLBACK.tick,
      surface: v("--color-surface") || FALLBACK.surface,
      border: v("--color-rule-strong") || FALLBACK.border,
      text: v("--color-ink") || FALLBACK.text,
    });
  }, [theme]);

  return colors;
}
