/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        bg: '#000000',
        surface: '#0f0f0f',
        'surface-2': '#1a1a1a',
        border: '#2a2a2a',
        text: '#e8e8e8',
        muted: '#666666',
        bombssquad: '#ff4d2e',
        icare: '#2edcb0',
        motorsport: '#f5c842',
      },
      fontFamily: {
        sans: ['var(--font-syne)', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
