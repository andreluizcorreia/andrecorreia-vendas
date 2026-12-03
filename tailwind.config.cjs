module.exports = {
  content: ['./*.html'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 500: '#10b981', 600: '#059669', 700: '#047857', 800: '#065f46', 900: '#064e3b' }
      },
      animation: { 'marquee': 'marquee 18s linear infinite', 'pulse-subtle': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite' },
      keyframes: { marquee: { '0%': { transform: 'translateX(0%)' }, '100%': { transform: 'translateX(-50%)' } } }
    }
  },
  corePlugins: { preflight: true }
};
