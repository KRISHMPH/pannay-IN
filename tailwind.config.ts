import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: "#070B14",
        charcoal: "#111827",
        cyanAccent: "#22D3EE",
        goldAccent: "#F59E0B",
      },
    },
  },
  plugins: [],
};
export default config;
