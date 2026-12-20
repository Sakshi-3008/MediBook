/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        medical: '#B91C1C',
        'medical-dark': '#991B1B',
        'medical-light': '#FEF2F2',
        ink: '#1F2937',
        muted: '#64748B',
        border: '#E5E7EB',
        canvas: '#F9FAFB'
      }
    }
  },
  plugins: []
};
