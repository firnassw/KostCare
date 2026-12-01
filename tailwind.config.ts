import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        display: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        teal: {
          DEFAULT: "rgb(var(--accent-rgb) / <alpha-value>)",
          dim: "rgb(var(--accent-rgb) / 0.12)",
        },
        kos: {
          bg: "var(--c-bg)",
          surface: "var(--c-surface)",
          raised: "var(--c-raised)",
          text: "var(--c-text)",
          text2: "var(--c-text-2)",
          muted: "var(--c-muted)",
          danger: "rgb(var(--danger-rgb) / <alpha-value>)",
          warn: "rgb(var(--warn-rgb) / <alpha-value>)",
          info: "rgb(var(--info-rgb) / <alpha-value>)",
        },
      },
      borderRadius: {
        card: "16px",
      },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      transitionDuration: {
        DEFAULT: "150ms",
      },
    },
  },
  plugins: [],
};

export default config;
