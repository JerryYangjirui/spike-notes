/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  // Disable preflight to avoid clashing with MUI's CSS-in-JS base styles.
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        primary: '#6D58FF',
        'primary-dark': '#4F3FD6',
        'primary-light': '#ECE9FF',
        cream: '#FFFDF7',
        ink: '#1F1A2E',
        danger: '#E23B3B',
        subject: {
          math: '#6D58FF',
          physics: '#2D9CDB',
          chem: '#EB5757',
        },
      },
      borderRadius: {
        pill: '999px',
      },
      fontFamily: {
        sans: ['"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
