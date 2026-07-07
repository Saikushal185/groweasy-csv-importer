import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#F97316", // GrowEasy orange (from the reference screenshots)
          dark: "#EA580C",
        },
      },
    },
  },
  plugins: [],
};

export default config;
