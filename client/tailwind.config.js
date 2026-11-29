/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--bd-bg) / <alpha-value>)',
        bg: 'rgb(var(--bd-bg) / <alpha-value>)',
        paper: 'rgb(var(--bd-paper) / <alpha-value>)',
        ink: 'rgb(var(--bd-ink) / <alpha-value>)',
        muted: 'rgb(var(--bd-muted) / <alpha-value>)',
        acc: 'rgb(var(--bd-acc) / <alpha-value>)',
        ok: 'rgb(var(--bd-ok) / <alpha-value>)',
        err: 'rgb(var(--bd-err) / <alpha-value>)',
        warn: 'rgb(var(--bd-warn) / <alpha-value>)'
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        persian: ['Vazirmatn', 'Sahel', 'system-ui', '-apple-system', '"Segoe UI"', 'Tahoma', 'sans-serif']
      },
      transitionTimingFunction: {
        beam: 'cubic-bezier(0.16, 1, 0.3, 1)'
      },
      animation: {
        'radar-pulse': 'radarSweep 1.8s cubic-bezier(0, 0.2, 0.8, 1) infinite',
        'fade-in': 'fadeIn 0.16s cubic-bezier(0.16, 1, 0.3, 1) forwards'
      },
      keyframes: {
        radarSweep: {
          '0%': { transform: 'scale(0.92)', opacity: '0.75' },
          '100%': { transform: 'scale(1.55)', opacity: '0' }
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        }
      }
    }
  },
  plugins: []
};
