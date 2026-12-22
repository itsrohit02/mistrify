/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#878380",
          50: "#FFF7ED",
          100: "#F2E8DA",
          200: "#E7D7C6",
          300: "#D5C2AD",
          400: "#7A7168",
          500: "#6B625A",
          600: "#4A423A",
          900: "#1C1C1C",
        },
        canvas: {
          DEFAULT: "#FFFCF8",
          soft: "#FFF5E9",
        },
        amber: {
          DEFAULT: "#FFA12D",
          dark: "#A54700",
          light: "#FFF0DA",
        },
        denim: {
          DEFAULT: "#B45309",
          dark: "#878380",
        },
        moss: {
          DEFAULT: "#15803D",
          light: "#DCFCE7",
        },
        rust: {
          DEFAULT: "#B91C1C",
          light: "#FEE2E2",
        },
        brand: {
          dark: "#923D0A",
          DEFAULT: "#B45309",
          light: "#FFE5C2",
        },
      },
      fontFamily: {
        display: ["'Space Grotesk'", "sans-serif"],
        body: ["'Work Sans'", "sans-serif"],
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "6px",
        lg: "10px",
      },
    },
  },
  plugins: [],
};
