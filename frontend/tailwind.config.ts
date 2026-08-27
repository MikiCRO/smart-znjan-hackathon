import type { Config } from "tailwindcss";

/**
 * Smart Žnjan design tokens.
 *
 * Identity palette is white · yellow · black. Two semantic colours (danger red,
 * ok green) are allowed *only* for status meaning (kritično / riješeno) — never
 * decoratively. No blues, violets or oranges anywhere.
 */
const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "ui-sans-serif", "sans-serif"],
      },
      colors: {
        /* Neutrals — near-black to white, very slightly cool. */
        ink: {
          50: "#f8f9fa",
          100: "#eceef1",
          200: "#d3d7de",
          300: "#a8aeb9",
          400: "#8d949f",
          500: "#787f8a",
          600: "#4a4f58",
          700: "#262a31",
          800: "#181b20",
          900: "#0e1013",
          950: "#050608",
        },
        /* Accent — Mediterranean sun. `sun-400` is the workhorse. */
        sun: {
          100: "#fff7d6",
          200: "#ffeda3",
          300: "#ffe066",
          400: "#ffd028",
          500: "#f5bd00",
          600: "#c99a00",
          700: "#8f6d00",
          800: "#5c4600",
        },
        /* Status only. */
        danger: {
          300: "#ff9a9d",
          400: "#ff6b70",
          500: "#e8484e",
          600: "#b32a30",
        },
        ok: {
          300: "#8fe8c0",
          400: "#4fd6a0",
          500: "#26b382",
          600: "#178060",
        },
      },
      /* Every shadow carries an offset and a soft blur - no zero-offset halos. */
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.05) inset, 0 10px 24px -16px rgba(0,0,0,0.9)",
        lift: "0 1px 0 0 rgba(255,255,255,0.07) inset, 0 20px 44px -24px rgba(0,0,0,0.95)",
        sun: "0 10px 26px -14px rgba(245, 189, 0, 0.55)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "toast-in": {
          from: { opacity: "0", transform: "translateY(12px) scale(0.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        "pulse-ring": {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        "fade-in": "fade-in 220ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "slide-up": "slide-up 320ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "scale-in": "scale-in 180ms cubic-bezier(0.16, 1, 0.3, 1) both",
        "toast-in": "toast-in 240ms cubic-bezier(0.16, 1, 0.3, 1) both",
        shimmer: "shimmer 1.6s infinite",
        "pulse-ring": "pulse-ring 3.2s ease-in-out infinite",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
