/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          purple:   '#1a0533',
          gold:     '#c9a227',
          'gold-light': '#e8c84a',
          magenta:  '#d0006f',
          cyan:     '#00b4d8',
          yellow:   '#f5c800',
          dark:     '#0a0a14',
          'dark-2': '#110d1e',
          'dark-3': '#1c1430',
        },
      },
      fontFamily: {
        display: ['var(--font-clash)', 'system-ui', 'sans-serif'],
        body:    ['var(--font-satoshi)', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'monospace'],
      },
      backgroundImage: {
        'hero-gradient':  'radial-gradient(ellipse at 20% 50%, #2d0a6e 0%, #0a0a14 50%, #0d1a3a 100%)',
        'card-gradient':  'linear-gradient(135deg, rgba(26,5,51,0.9) 0%, rgba(17,13,30,0.95) 100%)',
        'gold-gradient':  'linear-gradient(135deg, #c9a227 0%, #e8c84a 50%, #c9a227 100%)',
      },
      animation: {
        'float':      'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer':    'shimmer 2s linear infinite',
        'slide-up':   'slideUp 0.6s ease-out',
        'fade-in':    'fadeIn 0.5s ease-out',
      },
      keyframes: {
        float:   { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        slideUp: { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        fadeIn:  { from: { opacity: 0 }, to: { opacity: 1 } },
      },
      boxShadow: {
        'gold':   '0 0 30px rgba(201,162,39,0.3)',
        'purple': '0 0 30px rgba(26,5,51,0.5)',
        'glow':   '0 0 60px rgba(201,162,39,0.15)',
      },
    },
  },
  plugins: [],
}
