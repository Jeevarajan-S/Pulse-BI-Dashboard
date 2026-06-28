/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f4f6fa',
          100: '#e7ebf3',
          200: '#cbd5e6',
          300: '#9fb0cc',
          400: '#6c84ab',
          500: '#4a5f8a',
          600: '#374870',
          700: '#2b3a5c',
          800: '#1c2740',
          900: '#10162a',
          950: '#080b18',
        },
        accent: {
          50: '#eefcf6',
          100: '#d3f8e7',
          200: '#a3f0d1',
          300: '#67e0b4',
          400: '#33c895',
          500: '#16a87a',
          600: '#0e8763',
          700: '#0d6b51',
          800: '#0e5542',
          900: '#0d4636',
        },
        amber: {
          400: '#f5b14d',
          500: '#ec9620',
        },
        coral: {
          400: '#f17c6b',
          500: '#e35e4a',
        },
      },
      fontFamily: {
        display: ['"Sora"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,22,42,0.04), 0 8px 24px -8px rgba(16,22,42,0.08)',
        'card-hover': '0 4px 12px rgba(16,22,42,0.08), 0 16px 32px -12px rgba(16,22,42,0.14)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
