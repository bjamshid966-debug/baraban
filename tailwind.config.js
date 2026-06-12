/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        drum: {
          snare: '#c0a080',
          kick: '#2a1810',
          hihat: '#d4af37',
          tom1: '#8b4513',
          tom2: '#654321',
          tom3: '#3d2914',
          crash: '#ffd700',
          ride: '#b8860b',
          floor: '#1a0f0a',
          metal: '#c0c0c0',
        },
        studio: {
          dark: '#0d0d0d',
          darker: '#080808',
          accent: '#ff6b35',
          glow: '#ff9500',
          panel: '#1a1a1a',
          border: '#333333',
        },
      },
      animation: {
        'drum-hit': 'drumHit 0.15s ease-out',
        'glow-pulse': 'glowPulse 0.3s ease-out',
        'ripple': 'ripple 0.6s ease-out',
        'bounce-in': 'bounceIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
      },
      keyframes: {
        drumHit: {
          '0%': { transform: 'scale(1)', filter: 'brightness(1)' },
          '50%': { transform: 'scale(0.92)', filter: 'brightness(1.5)' },
          '100%': { transform: 'scale(1)', filter: 'brightness(1)' },
        },
        glowPulse: {
          '0%': { boxShadow: '0 0 0px currentColor' },
          '50%': { boxShadow: '0 0 30px currentColor' },
          '100%': { boxShadow: '0 0 0px currentColor' },
        },
        ripple: {
          '0%': { transform: 'scale(0.8)', opacity: '1' },
          '100%': { transform: 'scale(2)', opacity: '0' },
        },
        bounceIn: {
          '0%': { transform: 'scale(0)', opacity: '0' },
          '50%': { transform: 'scale(1.1)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      boxShadow: {
        'drum': 'inset 0 5px 15px rgba(255,255,255,0.2), inset 0 -5px 15px rgba(0,0,0,0.5), 0 10px 30px rgba(0,0,0,0.8)',
        'drum-active': 'inset 0 2px 5px rgba(255,255,255,0.1), inset 0 -2px 5px rgba(0,0,0,0.3), 0 5px 15px rgba(0,0,0,0.8)',
        'glow-orange': '0 0 20px rgba(255, 107, 53, 0.5), 0 0 40px rgba(255, 107, 53, 0.3)',
        'glow-gold': '0 0 20px rgba(255, 215, 0, 0.5), 0 0 40px rgba(255, 215, 0, 0.3)',
      },
    },
  },
  plugins: [],
};
