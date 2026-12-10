import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0F1B4C',
          accent: '#6C63FF',
          'accent-soft': '#8B9CFF',
          lavender: '#F3F2FF',
          'lavender-tint': '#F0EFFF',
        },
        status: {
          green: '#15803D',
          'green-bg': '#DCFCE7',
          amber: '#B45309',
          'amber-bg': '#FEF3C7',
          red: '#BA1A1A',
          'red-bg': '#FFDAD6',
          blue: '#1D4ED8',
          'blue-bg': '#DBEAFE',
          purple: '#6D28D9',
          'purple-bg': '#EDE9FE',
        },
        surface: {
          base: '#FFFFFF',
          canvas: '#FBF8FD',
          muted: '#F5F2F8',
          subtle: '#F3F2FF',
          border: '#E2E1ED',
          'border-strong': '#C6C5D0',
        },
        ink: {
          primary: '#0F1B4C',
          body: '#1B1B1F',
          muted: '#45464F',
          subtle: '#767680',
        },
      },
      borderRadius: {
        card: '16px',
        'card-lg': '24px',
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(15, 27, 76, 0.06)',
        lift: '0 12px 28px -6px rgba(15, 27, 76, 0.12)',
        glow: '0 0 0 4px rgba(108, 99, 255, 0.15)',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'sans-serif'],
        sans: ['"Inter"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [forms],
};
