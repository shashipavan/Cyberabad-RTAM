/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        gov: {
          50: "#eef4fb",
          100: "#d9e6f5",
          200: "#b3cceb",
          300: "#7fa8da",
          400: "#4a7fc4",
          500: "#2a5fa8",
          600: "#1e4884",
          700: "#173a6b",
          800: "#0f2747",
          900: "#0a1c34",
          950: "#050e1c",
        },
        saffron: {
          400: "#ff9d3c",
          500: "#ff8c1a",
          600: "#e67200",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "Segoe UI",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgb(15 39 71 / 0.08), 0 1px 2px -1px rgb(15 39 71 / 0.08)",
        elevated:
          "0 10px 25px -5px rgb(15 39 71 / 0.10), 0 8px 10px -6px rgb(15 39 71 / 0.06)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.25s ease-out",
      },
    },
  },
  plugins: [],
};
