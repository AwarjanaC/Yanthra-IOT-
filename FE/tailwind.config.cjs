/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          900: "#121358",
          800: "#232F72",
          700: "#2F578A",
          500: "#36ADA3",
        },
      },
    },
  },
  plugins: [],
};
