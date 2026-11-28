import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f7f8fa",
        ink: "#101828",
        muted: "#667085",
        signal: "#6758e8",
        mint: "#15b88a",
      },
    },
  },
  plugins: [],
};

export default config;
