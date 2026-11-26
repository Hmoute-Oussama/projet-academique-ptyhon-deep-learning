/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: '#f6f6f4',
          100: '#e9e8e3',
          200: '#d3d1ca',
          300: '#b1aea3',
          400: '#8a8678',
          500: '#6b6759',
          600: '#534f43',
          700: '#3d3a31',
          800: '#29271f',
          900: '#1a1813',
          950: '#0e0d0a',
        },
        clay: {
          50: '#fdf8f3',
          100: '#f9ede0',
          200: '#f0d5b5',
          300: '#e4b583',
          400: '#d6924e',
          500: '#c2762f',
          600: '#a85d23',
          700: '#884720',
          800: '#6e3a20',
          900: '#5c311f',
          950: '#331810',
        },
        sage: {
          50: '#f3f6f1',
          100: '#e3e9dd',
          200: '#c7d3bd',
          300: '#a0b692',
          400: '#7a9468',
          500: '#5d7849',
          600: '#48603a',
          700: '#3a4c30',
          800: '#2f3d28',
          900: '#283323',
        },
        surface: {
          light: '#faf9f7',
          DEFAULT: '#ffffff',
          dark: '#0e0d0a',
          muted: '#f3f1ec',
          subtle: '#e9e8e3',
        },
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', '"Times New Roman"', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"SF Mono"', 'Consolas', 'monospace'],
      },
      fontSize: {
        'display-lg': ['3.5rem', { lineHeight: '1.05', letterSpacing: '-0.02em' }],
        'display': ['2.75rem', { lineHeight: '1.1', letterSpacing: '-0.015em' }],
        'display-sm': ['2rem', { lineHeight: '1.15', letterSpacing: '-0.01em' }],
      },
      boxShadow: {
        'card': '0 1px 2px rgba(26, 24, 19, 0.04), 0 1px 3px rgba(26, 24, 19, 0.06)',
        'card-hover': '0 8px 24px rgba(26, 24, 19, 0.08), 0 2px 6px rgba(26, 24, 19, 0.04)',
        'deep': '0 12px 40px rgba(26, 24, 19, 0.12)',
      },
      borderRadius: {
        'xl': '0.625rem',
        '2xl': '0.875rem',
        '3xl': '1.25rem',
      },
      transitionTimingFunction: {
        'smooth': 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.4s cubic-bezier(0.32, 0.72, 0, 1)',
        'fade-in': 'fade-in 0.3s ease-out',
      },
    },
  },
  plugins: [],
};
