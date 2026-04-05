import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Dear Frank palette — warm, calm, grounded
        ink: "#1a1a1a",
        paper: "#faf8f5",
        warmth: "#e8d5c4",
        sage: "#8a9a8b",
        rust: "#c17b5c",
        muted: "#6b6459",
        border: "rgba(26,26,26,0.1)",
      },
      fontFamily: {
        serif: ["ui-serif", "Georgia", "serif"],
        sans: ["ui-sans-serif", "system-ui"],
      },
    },
  },
  plugins: [],
};

export default config;
