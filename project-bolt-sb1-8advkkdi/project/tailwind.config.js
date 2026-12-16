/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#070D1A',
          900: '#0A1222',
          850: '#0E1830',
          800: '#131F3A',
          700: '#1B2A4A',
          600: '#26395F',
        },
        accent: {
          500: '#2F81F7',
          400: '#4C94FF',
          300: '#7FB2FF',
          200: '#B4D2FF',
        },
        success: { 500: '#2EA96F', 400: '#4CC08A' },
        warning: { 500: '#D99A2B', 400: '#E7B04C' },
        danger: { 500: '#D64550', 400: '#E4636D' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
