/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-2': 'var(--surface-2)',
        primary: 'var(--primary)',
        'primary-strong': 'var(--primary-strong)',
        'primary-soft': 'var(--primary-soft)',
        text: 'var(--text)',
        muted: 'var(--muted)',
        border: 'var(--border)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        danger: 'var(--danger)',
        'gold-accent': 'var(--gold-accent)',
        wa: '#25D366'
      },
      fontFamily: { sans: ['Tajawal', 'system-ui', 'sans-serif'] },
      borderRadius: { card: '16px', img: '12px' },
      boxShadow: {
        card: '0 4px 16px rgba(201, 95, 130, 0.10)',
        hover: '0 8px 28px rgba(201, 95, 130, 0.16)'
      },
      keyframes: {
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
        fadeUp: { '0%': { opacity: '0', transform: 'translateY(12px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        bump: { '0%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.25)' }, '100%': { transform: 'scale(1)' } }
      },
      animation: {
        shimmer: 'shimmer 1.4s linear infinite',
        'fade-up': 'fadeUp 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        bump: 'bump 0.3s ease'
      }
    }
  },
  plugins: []
};
