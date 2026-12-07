/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    // 각 앱에서 이 프리셋을 확장할 때 앱의 content 경로를 추가
  ],
  theme: {
    extend: {
      // 기존 gaia의 rpx(px→rem) 유틸리티 통합
      spacing: {
        'safe-top': 'env(safe-area-inset-top)',
        'safe-left': 'env(safe-area-inset-left)',
        'safe-right': 'env(safe-area-inset-right)',
        'safe-bottom': 'env(safe-area-inset-bottom)',
        ...Array.from({ length: 500 }, (_, i) => i + 1).reduce((acc, px) => {
          acc[`${px}rpx`] = `${(px / 16).toFixed(3)}rem`;
          return acc;
        }, {}),
      },
      fontSize: {
        ...Array.from({ length: 50 }, (_, i) => i + 1).reduce((acc, px) => {
          acc[`${px}rpx`] = `${(px / 16).toFixed(3)}rem`;
          return acc;
        }, {}),
      },
      lineHeight: {
        ...Array.from({ length: 100 }, (_, i) => i + 1).reduce((acc, px) => {
          acc[`${px}rpx`] = `${(px / 16).toFixed(3)}rem`;
          return acc;
        }, {}),
      },
      borderRadius: {
        ...Array.from({ length: 100 }, (_, i) => i + 1).reduce((acc, px) => {
          acc[`${px}rpx`] = `${(px / 16).toFixed(3)}rem`;
          return acc;
        }, {}),
      },
      fontFamily: {
        pretendard: ['var(--font-pretendard)'],
      },
      maxWidth: {
        'frame-tablet': '1024px',
      },
      colors: {
        transparent: 'transparent',
        current: 'currentColor',
        white: '#ffffff',
        background: '#FFFFFF',
        surface: '#FBFBFB',
        'surface-sub': '#F3F3F3',
        gray: {
          50: '#F0F0F0',
          70: '#F4F4F4',
          100: '#F8F8F8',
          200: '#EEEEEE',
          300: '#CCCCCC',
          400: '#AAAAAA',
          500: '#979797',
          550: '#898989',
          600: '#767676',
          700: '#666666',
          800: '#363636',
          900: '#191919',
        },
        blue: {
          100: '#CCDEFF',
          200: '#99BBFF',
          300: '#6695FF',
          400: '#3F75FF',
          500: '#0041FF',
          600: '#0032DB',
          700: '#0025B7',
          800: '#001993',
          900: '#00127A',
          DEFAULT: '#0041FF',
          light: '#007AFE',
          dark: '#003EE8',
        },
        red: {
          100: '#FEDCCB',
          200: '#FDB097',
          300: '#F97B63',
          400: '#F4493D',
          500: '#EE0005',
          600: '#CC0016',
          700: '#B7103F',
          800: '#930A3D',
          900: '#7A063C',
        },
        yellow: {
          100: '#FEFCCB',
          200: '#FEF898',
          300: '#FEF265',
          400: '#FDED3F',
          500: '#FDE500',
          600: '#D9C200',
          700: '#B6A100',
          800: '#928000',
          900: '#796900',
          DEFAULT: '#FDE500',
          dark: '#F4BD1B',
        },
        orange: {
          550: '#FF4C14',
        },
        sky: {
          350: '#56C5F2',
          650: '#2481BE',
        },
        indigo: {
          450: '#4C5EFF',
        },
      },
    },
  },
  plugins: [
    require('tailwind-scrollbar-hide'),
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
    require('@tailwindcss/aspect-ratio'),
  ],
};
