/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dsbi: {
          navy: '#003764',
          blue: '#005a9c',
          etsi: '#0066b2',
          accent: '#0284c7',
          sky: '#38bdf8',
          light: '#e0f2fe',
          bg: '#f4f6fa',
          card: '#ffffff',
          border: '#dbe2ea',
          text: '#1f2937',
          muted: '#64748b'
        }
      }
    },
  },
  plugins: [],
}
