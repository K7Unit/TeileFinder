/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "media",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      minHeight: {
        tap: "44px",
      },
      minWidth: {
        tap: "44px",
      },
      colors: {
        wsk: {
          // Workshop accent — high-contrast orange for touch targets
          accent: "#f97316",
          "accent-dark": "#ea580c",
        },
      },
    },
  },
  plugins: [],
};
