/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/sidepanel/**/*.{html,tsx,ts}',
    './src/popup/**/*.{html,tsx,ts}',
  ],
  theme: {
    extend: {
      colors: {
        // Halo brand colors
        halo: {
          dark: '#0A0B1A',
          surface: '#13142B',
          card: '#1C1D38',
          border: '#2D2E52',
          primary: '#7C5CFC',
          'primary-hover': '#6B4DE6',
          accent: '#00D9C0',
          'accent-glow': 'rgba(0, 217, 192, 0.15)',
          text: '#E8E9F3',
          'text-dim': '#9B9CBA',
          'text-muted': '#6B6C8A',
          success: '#22C55E',
          warning: '#F59E0B',
          error: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(124, 92, 252, 0.4)' },
          '50%': { boxShadow: '0 0 0 8px rgba(124, 92, 252, 0)' },
        },
      },
    },
  },
  plugins: [],
};
