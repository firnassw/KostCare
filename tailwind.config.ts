import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1.25rem",
        sm: "1.75rem",
        lg: "2.5rem",
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-body)"],
        display: ["var(--font-display)"],
        ui: ["var(--font-ui)"],
        mono: ["var(--font-outlier)"],
      },
      colors: {
        teal: {
          DEFAULT: "var(--color-accent)",
          dim: "var(--color-accent-soft)",
        },
        amber: {
          warm: "var(--color-warn)",
        },
        pop: {
          yellow: "var(--pop-yellow)",
          sky: "var(--pop-sky)",
          mint: "var(--pop-mint)",
          orange: "var(--pop-orange)",
          pink: "var(--pop-pink)",
          violet: "var(--pop-violet)",
        },
        kos: {
          bg: "var(--color-paper)",
          surface: "var(--color-surface)",
          raised: "var(--color-paper-2)",
          stone: "var(--color-paper-3)",
          tinted: "var(--color-accent-soft)",
          text: "var(--color-ink)",
          text2: "var(--color-ink-2)",
          muted: "var(--color-muted)",
          dark: "var(--color-dark-card)",
          danger: "var(--color-error)",
          warn: "var(--color-warn)",
          info: "var(--color-info)",
        },
      },
      borderRadius: {
        card: "var(--radius-card)",
        input: "var(--radius-input)",
      },
      transitionTimingFunction: {
        DEFAULT: "var(--ease-out)",
      },
      transitionDuration: {
        DEFAULT: "var(--dur-short)",
      },
    },
  },
  plugins: [],
};

export default config;
