/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#07070c",
        "obsidian-soft": "#0b0b12",
        "pixel-blue": "#7aa2ff",
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "system-ui", "sans-serif"],
      },
      animation: {
        "float-slow": "floatSlow 5.5s ease-in-out infinite",
        "float-delayed": "floatSlow 5.5s ease-in-out 1.4s infinite",
        "pulse-glow": "pulseGlow 3s ease-in-out infinite",
      },
      keyframes: {
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.85", filter: "drop-shadow(0 0 10px rgba(122,162,255,0.55))" },
          "50%": { opacity: "1", filter: "drop-shadow(0 0 22px rgba(122,162,255,0.95))" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
