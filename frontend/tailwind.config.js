/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: '#f4f7f5',
        ink: {
          DEFAULT: '#141619',
          muted: '#5a6270',
        },
        pine: {
          50: '#eef7f4',
          100: '#d4ebe4',
          200: '#a9d7ca',
          300: '#74bcab',
          500: '#1f7a65',
          600: '#17594a',
          700: '#13493d',
          800: '#0f3a31',
          900: '#0b2c25',
        },
        brand: {
          50: '#eef7f4',
          100: '#d4ebe4',
          200: '#a9d7ca',
          300: '#74bcab',
          400: '#359c85',
          500: '#1f7a65',
          600: '#17594a',
          700: '#13493d',
          800: '#0f3a31',
          900: '#0b2c25',
          950: '#061c17',
        },
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(20, 22, 25, 0.04)',
        soft: '0 12px 32px -12px rgba(20, 22, 25, 0.08), 0 2px 6px -2px rgba(23, 89, 74, 0.06)',
      },
    },
  },
  plugins: [],
};
