/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{html,ts,scss}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      // Material Design 3 Color System
      colors: {
        // Primary — Blue
        primary: {
          DEFAULT: '#1565C0',
          50: '#E3F2FD',
          100: '#BBDEFB',
          200: '#90CAF9',
          300: '#64B5F6',
          400: '#42A5F5',
          500: '#2196F3',
          600: '#1E88E5',
          700: '#1976D2',
          800: '#1565C0',
          900: '#0D47A1',
          950: '#082A6A',
        },
        // Secondary — Teal
        secondary: {
          DEFAULT: '#00897B',
          50: '#E0F2F1',
          100: '#B2DFDB',
          200: '#80CBC4',
          300: '#4DB6AC',
          400: '#26A69A',
          500: '#009688',
          600: '#00897B',
          700: '#00796B',
          800: '#00695C',
          900: '#004D40',
        },
        // Error — Red
        error: {
          DEFAULT: '#C62828',
          50: '#FFEBEE',
          100: '#FFCDD2',
          400: '#EF5350',
          700: '#D32F2F',
          900: '#B71C1C',
        },
        // Warning — Amber
        warning: {
          DEFAULT: '#F57F17',
          50: '#FFF8E1',
          400: '#FFCA28',
          700: '#F9A825',
        },
        // Success — Green
        success: {
          DEFAULT: '#2E7D32',
          50: '#E8F5E9',
          400: '#66BB6A',
          700: '#388E3C',
        },
        // Surface colors (Material Design 3)
        surface: {
          DEFAULT: '#FFFFFF',
          dim: '#DDE3EA',
          bright: '#F8F9FF',
          'container-lowest': '#FFFFFF',
          'container-low': '#F2F3FA',
          container: '#E6E8EF',
          'container-high': '#DCE2E9',
          'container-highest': '#D6DBE3',
        },
        // Dark mode surfaces
        'surface-dark': {
          DEFAULT: '#111418',
          dim: '#111418',
          bright: '#37393E',
          'container-lowest': '#0C0E12',
          'container-low': '#191C20',
          container: '#1D2024',
          'container-high': '#272A2F',
          'container-highest': '#32353A',
        },
        // Neutral
        neutral: {
          10: '#191C20',
          20: '#2E3135',
          30: '#44474B',
          40: '#5C5F63',
          50: '#74777C',
          60: '#8E9195',
          70: '#A9ACAF',
          80: '#C4C7CB',
          90: '#E1E3E6',
          95: '#EFF1F3',
          99: '#FAFCFE',
        },
      },
      fontFamily: {
        sans: ['Google Sans', 'Roboto', 'system-ui', 'sans-serif'],
        mono: ['Roboto Mono', 'monospace'],
      },
      fontSize: {
        // Material Design 3 Typography
        'display-large': ['57px', { lineHeight: '64px', letterSpacing: '-0.25px' }],
        'display-medium': ['45px', { lineHeight: '52px', letterSpacing: '0' }],
        'display-small': ['36px', { lineHeight: '44px', letterSpacing: '0' }],
        'headline-large': ['32px', { lineHeight: '40px', letterSpacing: '0' }],
        'headline-medium': ['28px', { lineHeight: '36px', letterSpacing: '0' }],
        'headline-small': ['24px', { lineHeight: '32px', letterSpacing: '0' }],
        'title-large': ['22px', { lineHeight: '28px', letterSpacing: '0' }],
        'title-medium': ['16px', { lineHeight: '24px', letterSpacing: '0.15px', fontWeight: '500' }],
        'title-small': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '500' }],
        'label-large': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '500' }],
        'label-medium': ['12px', { lineHeight: '16px', letterSpacing: '0.5px', fontWeight: '500' }],
        'label-small': ['11px', { lineHeight: '16px', letterSpacing: '0.5px', fontWeight: '500' }],
        'body-large': ['16px', { lineHeight: '24px', letterSpacing: '0.5px' }],
        'body-medium': ['14px', { lineHeight: '20px', letterSpacing: '0.25px' }],
        'body-small': ['12px', { lineHeight: '16px', letterSpacing: '0.4px' }],
      },
      borderRadius: {
        'xs': '4px',
        'sm': '8px',
        'md': '12px',
        'lg': '16px',
        'xl': '28px',
        'full': '9999px',
      },
      boxShadow: {
        'elevation-1': '0px 1px 2px rgba(0,0,0,0.3), 0px 1px 3px 1px rgba(0,0,0,0.15)',
        'elevation-2': '0px 1px 2px rgba(0,0,0,0.3), 0px 2px 6px 2px rgba(0,0,0,0.15)',
        'elevation-3': '0px 4px 8px 3px rgba(0,0,0,0.15), 0px 1px 3px rgba(0,0,0,0.3)',
        'elevation-4': '0px 6px 10px 4px rgba(0,0,0,0.15), 0px 2px 3px rgba(0,0,0,0.3)',
        'elevation-5': '0px 8px 12px 6px rgba(0,0,0,0.15), 0px 4px 4px rgba(0,0,0,0.3)',
      },
      animation: {
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'slide-in-up': 'slideInUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'spin-slow': 'spin 2s linear infinite',
      },
      keyframes: {
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.9)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
        '68': '17rem',
        '72': '18rem',
        '84': '21rem',
        '96': '24rem',
        '128': '32rem',
      },
      screens: {
        'xs': '360px',
        'sm': '600px',
        'md': '905px',
        'lg': '1240px',
        'xl': '1440px',
        '2xl': '1920px',
      },
      zIndex: {
        'sidebar': '100',
        'topbar': '200',
        'modal-backdrop': '300',
        'modal': '400',
        'notification': '500',
        'tooltip': '600',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms')({
      strategy: 'class',
    }),
  ],
};
