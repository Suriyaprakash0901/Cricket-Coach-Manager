/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        pitch: '#0f1f0f',
        'cricket-gold': '#FFD700',
        'cricket-green': '#1a7a1a',
      },
    },
  },
  plugins: [],
}
