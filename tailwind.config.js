/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        'manrope': ['Manrope', 'sans-serif'],
      },
      colors: {
        'primary-pink': '#eb2f8e',
        'primary-green': '#26bf94',
        'primary-orange': '#e4572e',
        'primary-gold': '#bf9853',
      },
    },
  },
  plugins: [],
}


