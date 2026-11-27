/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--bg-canvas) / <alpha-value>)',
        elevated: 'rgb(var(--bg-elevated) / <alpha-value>)',
        card: {
          DEFAULT: 'rgb(var(--bg-card) / <alpha-value>)',
          hover: 'rgb(var(--bg-card-hover) / <alpha-value>)'
        },
        inset: 'rgb(var(--bg-inset) / <alpha-value>)',
        line: {
          DEFAULT: 'rgb(var(--border-line) / <alpha-value>)',
          strong: 'rgb(var(--border-line-strong) / <alpha-value>)'
        },
        ink: {
          DEFAULT: 'rgb(var(--text-ink) / <alpha-value>)',
          muted: 'rgb(var(--text-ink-muted) / <alpha-value>)',
          subtle: 'rgb(var(--text-ink-subtle) / <alpha-value>)'
        },
        cta: {
          DEFAULT: 'rgb(var(--cta-bg) / <alpha-value>)',
          hover: 'rgb(var(--cta-hover) / <alpha-value>)',
          ink: 'rgb(var(--cta-ink) / <alpha-value>)'
        },
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          ink: 'rgb(var(--accent-ink) / <alpha-value>)'
        },
        status: {
          lan: '#34d399',
          relay: '#f59e0b',
          error: '#f87171'
        }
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
          '100%': { transform: 'scale(1.6)', opacity: '0' }
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'scale(0.98)' },
          '100%': { opacity: '1', transform: 'scale(1)' }
        }
      }
    }
  },
  plugins: []
};
