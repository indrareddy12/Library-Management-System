/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Enables toggle via class="dark" on <html> or <body>
  theme: {
    extend: {
      colors: {
        // Sleek UI colors
        primary: {
          50: '#f5f7ff',
          100: '#ebf0ff',
          200: '#d6e0ff',
          300: '#b3c7ff',
          400: '#80a3ff',
          500: '#4d7cff', // main indigo-blue
          600: '#1a4fff',
          700: '#0033e6',
          800: '#0026b3',
          900: '#001a80',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
