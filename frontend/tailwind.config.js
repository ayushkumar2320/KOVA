/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F5F4F0',
        primary: '#111111',
        secondary: '#777777',
        surface: '#FFFFFF',
        borderline: '#E5E5E5',
        stonebg: '#EAE8E2',
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '18px',
        pill: '9999px',
      },
      letterSpacing: {
        editorial: '-0.04em',
        tightish: '-0.02em',
        widecaps: '0.18em',
      },
      boxShadow: {
        soft: '0 8px 30px rgba(17, 17, 17, 0.05)',
        hover: '0 20px 50px rgba(17, 17, 17, 0.08)',
      },
    },
  },
  plugins: [],
};
