import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef2ff", 100: "#e0e7ff", 200: "#c7d2fe", 300: "#a5b4fc", 400: "#818cf8",
          500: "#6366f1", 600: "#4f46e5", 700: "#4338ca", 800: "#3730a3", 900: "#312e81",
        },
        accent: { 400: "#2dd4bf", 500: "#14b8a6", 600: "#0d9488" },
      },
      fontFamily: { sans: ["var(--font-latin)", "var(--font-deva)", "system-ui", "sans-serif"] },
      boxShadow: {
        soft: "0 1px 2px rgb(0 0 0 / 0.04), 0 8px 24px -8px rgb(0 0 0 / 0.08)",
        float: "0 10px 40px -10px rgb(79 70 229 / 0.25), 0 2px 8px rgb(0 0 0 / 0.06)",
      },
      keyframes: {
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-12px)" } },
        blob: {
          "0%,100%": { transform: "translate(0,0) scale(1)" },
          "33%": { transform: "translate(40px,-30px) scale(1.1)" },
          "66%": { transform: "translate(-30px,30px) scale(0.95)" },
        },
        "fade-up": { from: { opacity: "0", transform: "translateY(16px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "nav-in": { from: { opacity: "0", transform: "translateY(-24px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "pop-in": { from: { opacity: "0", transform: "scale(0.9) translateY(8px)" }, to: { opacity: "1", transform: "scale(1) translateY(0)" } },
        gradient: { "0%,100%": { backgroundPosition: "0% 50%" }, "50%": { backgroundPosition: "100% 50%" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
        ring: { "0%": { transform: "scale(0.8)", opacity: "0.6" }, "100%": { transform: "scale(2)", opacity: "0" } },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "float-slow": "float 9s ease-in-out infinite",
        blob: "blob 14s ease-in-out infinite",
        "fade-up": "fade-up 0.7s cubic-bezier(0.22,1,0.36,1) both",
        "nav-in": "nav-in 0.7s cubic-bezier(0.22,1,0.36,1) both",
        "pop-in": "pop-in 0.5s cubic-bezier(0.22,1,0.36,1) both",
        gradient: "gradient 6s ease infinite",
        ring: "ring 2s ease-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
