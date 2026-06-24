/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          900: "#0a0e1a",
          800: "#0f1628",
          700: "#141d35",
          500: "#14b8a6",
          400: "#2dd4bf",
        },
      },
    },
  },
  plugins: [],
};
