/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'night': {
          950: '#050a14',
          900: '#0a1628',
          800: '#122240',
          700: '#1a2e58',
        },
        'bronze': {
          50: '#faf6f1',
          100: '#f0e4d3',
          200: '#e4c9a8',
          300: '#d4a574',
          400: '#c48b4a',
          500: '#b07338',
          600: '#8f5a2c',
          700: '#6b4421',
          800: '#4a2e16',
          900: '#2d1b0d',
        },
        'cinnabar': {
          500: '#c45c5c',
          600: '#a84444',
        },
        'star': {
          100: '#ffffff',
          200: '#f5f5f5',
          300: '#e0e0e0',
        }
      },
      fontFamily: {
        'song': ['SimSun', 'STSong', 'Source Han Serif SC', 'serif'],
        'kai': ['KaiTi', 'STKaiti', 'serif'],
      },
      boxShadow: {
        'bronze-glow': '0 0 20px rgba(212, 165, 116, 0.3)',
        'star-glow': '0 0 10px rgba(255, 255, 255, 0.5)',
      },
      animation: {
        'twinkle': 'twinkle 3s ease-in-out infinite',
        'rotate-slow': 'rotate 60s linear infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        twinkle: {
          '0%, 100%': { opacity: '0.7' },
          '50%': { opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
}
