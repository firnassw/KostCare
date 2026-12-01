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
  accent: "rgb(32 201 151)",
  grid: "rgba(237,236,232,0.08)",
  tick: "#8b8983",
  surface: "#1a1a19",
  border: "rgba(237,236,232,0.14)",
  text: "#edece8",
};

/** Recharts needs literal colors, so read the theme tokens from CSS. */
export function useChartColors(): ChartColors {
  const { theme } = useTheme();
  const [colors, setColors] = useState<ChartColors>(FALLBACK);

  useEffect(() => {
    const s = getComputedStyle(document.documentElement);
    const v = (name: string) => s.getPropertyValue(name).trim();
    setColors({
      accent: `rgb(${v("--accent-rgb")})`,
      grid: v("--c-border"),
      tick: v("--c-muted"),
      surface: v("--c-surface"),
      border: v("--c-border-strong"),
      text: v("--c-text"),
    });
  }, [theme]);

  return colors;
}
