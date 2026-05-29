/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          slate: '#0F172A', // Slate 900
          slateLight: '#1E293B', // Slate 800
          accent: '#0EA5E9', // Sky 500
          accentHover: '#0284C7', // Sky 600
        },
        engagement: {
          passive: '#64748B', // Gray/Slate 500
          casual: '#3B82F6', // Blue 500
          engaged: '#10B981', // Green 500
          highly: '#8B5CF6', // Purple 500
        },
        dropoff: {
          low: '#10B981', // Green
          medium: '#F59E0B', // Yellow
          high: '#F97316', // Orange
          severe: '#EF4444', // Red
        }
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        }
      }
    },
  },
  plugins: [],
}
