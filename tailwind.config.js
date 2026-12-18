/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // deep ink base
        charcoal: {
          950: '#06080c',
          900: '#0b0e14',
          850: '#0f131a',
          800: '#151a23',
          700: '#1e2530',
          600: '#2b3441',
        },
        // cobalt accent (all shades used across the app)
        accent: {
          200: '#bcd2ff',
          300: '#93b8ff',
          400: '#6b9bff',
          500: '#4f82f5',
          600: '#3566dc',
        },
        violet: { glow: '#8b7bff' },
        success: { DEFAULT: '#2dd4a0', dim: '#1fae82' },
        warning: { DEFAULT: '#f5b34a', dim: '#d99428' },
        error: { DEFAULT: '#f0605d', dim: '#d84744' },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 32px rgba(79, 130, 245, 0.35)',
        'glow-sm': '0 0 16px rgba(79, 130, 245, 0.22)',
        card: '0 10px 40px rgba(0,0,0,0.45)',
        window: '0 30px 90px -20px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.06)',
      },
      keyframes: {
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        blink: {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        marquee: 'marquee 38s linear infinite',
        blink: 'blink 1.1s steps(1) infinite',
      },
    },
  },
  plugins: [],
};
