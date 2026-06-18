/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Deep red/maroon primary, loosely inspired by the textile industry's
        // visual language (warm, industrial) rather than any specific
        // company's mark — this is a synthetic demonstration brand.
        brand: {
          50: '#fdf2f2', 100: '#fce1e0', 200: '#fac5c2', 300: '#f29d98',
          400: '#e8675e', 500: '#d9362b', 600: '#b82a21', 700: '#8f211a',
          800: '#6b1a15', 900: '#4a1210', 950: '#2d0b0a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Lexend', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 8px -2px rgba(15, 23, 42, 0.06)',
        'card-hover': '0 4px 16px -4px rgba(15, 23, 42, 0.12), 0 2px 6px -2px rgba(15, 23, 42, 0.08)',
        glow: '0 0 0 1px rgba(217, 54, 43, 0.08), 0 8px 24px -8px rgba(217, 54, 43, 0.25)',
      },
    },
  },
  plugins: [],
};
