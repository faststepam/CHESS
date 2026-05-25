/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        midnight: '#020617',
        ember: '#f97316',
        brass: '#d4a373'
      },
      boxShadow: {
        glow: '0 20px 60px rgba(249, 115, 22, 0.25)'
      }
    }
  },
  plugins: []
};