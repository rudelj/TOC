/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        etsi: {
          blue: '#00457C',
          light: '#E6EFF5',
          accent: '#0083CA',
          dark: '#002B4D',
          gold: '#EAAA00',
          teal: '#00A3AD',
          danger: '#D9381E',
          success: '#107C41',
          warning: '#F58220'
        }
      }
    },
  },
  plugins: [],
}
