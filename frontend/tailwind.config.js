/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#0b1220',
          surface: '#0f172a',
          panel: '#111b2e',
          border: '#1e293b',
          cyan: '#00f5ff',
          purple: '#7a5cff',
          green: '#00ff9d',
          red: '#ff3b5c',
          yellow: '#ffd700',
          text: '#e2e8f0',
          muted: '#64748b',
          dim: '#475569',
        },
      },
      boxShadow: {
        'glow-cyan': '0 0 15px rgba(0, 245, 255, 0.15), 0 0 30px rgba(0, 245, 255, 0.05)',
        'glow-cyan-lg': '0 0 20px rgba(0, 245, 255, 0.25), 0 0 40px rgba(0, 245, 255, 0.1)',
        'glow-purple': '0 0 15px rgba(122, 92, 255, 0.15), 0 0 30px rgba(122, 92, 255, 0.05)',
        'glow-green': '0 0 12px rgba(0, 255, 157, 0.2)',
        'glow-red': '0 0 12px rgba(255, 59, 92, 0.2)',
      },
      backgroundImage: {
        'cyber-grid': 'linear-gradient(rgba(0,245,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,245,255,0.03) 1px, transparent 1px)',
      },
      backgroundSize: {
        'grid-40': '40px 40px',
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'data-flash': 'dataFlash 0.6s ease-out',
        'float-up': 'floatUp 0.3s ease-out',
        'scan-line': 'scanLine 3s linear infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 15px rgba(0,245,255,0.1)' },
          '50%': { boxShadow: '0 0 25px rgba(0,245,255,0.25)' },
        },
        dataFlash: {
          '0%': { opacity: '0.5', textShadow: '0 0 10px rgba(0,245,255,0.8)' },
          '100%': { opacity: '1', textShadow: '0 0 0px transparent' },
        },
        floatUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scanLine: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
      },
    },
  },
  plugins: [],
}
