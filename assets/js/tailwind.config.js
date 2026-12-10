/*
 * KEZA design system — shared Tailwind configuration (dark & gold).
 *
 * The token NAMES are the ones from the original Stitch exports, so every
 * screen and script keeps working; their VALUES now describe the final
 * black/charcoal + champagne-gold theme:
 *   light-surface*      → page and card backgrounds (near-black → charcoal)
 *   light-on-surface*   → ivory text and muted grey text
 *   light-primary       → mustard gold (buttons, active states, accents)
 * Loaded right after the Tailwind Play CDN script on every page.
 */
globalThis.tailwind = globalThis.tailwind || {};
globalThis.tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Gold scale used for accents, charts and gradients.
        'gold': {
          50: '#FBF3E0',
          100: '#F3E0B5',
          200: '#EACB8C',
          300: '#E2B65F',
          400: '#D4A04A',
          500: '#B8862F',
          600: '#8E6824',
          700: '#5C4419',
          800: '#33270F',
        },
        'ink': {
          950: '#080809',
          900: '#0D0D0E',
          850: '#111112',
          800: '#151516',
          750: '#1A1A1C',
          700: '#202022',
          600: '#2B2B2E',
        },

        // Original Stitch token names → dark & gold values.
        'deep-forest': '#2B2B2E',
        'darker-forest': '#C4923A',
        'warm-ivory': '#F2EEE6',
        'soft-sage': '#E6CB8E',
        'muted-grey': '#8A857D',
        'charcoal': '#151516',
        'pure-white': '#FFFFFF',
        'sage-tint': '#33270F',
        'forest-tint': '#33270F',
        'forest-mid': '#B8862F',
        'earth-terracotta': '#E07A5F',
        'divider-soft': '#262628',
        'light-primary': '#D9A94E',
        'light-on-primary': '#16120A',
        'light-primary-container': '#33270F',
        'light-on-primary-container': '#F3E0B5',
        'light-secondary': '#E6CB8E',
        'light-on-secondary': '#16120A',
        'light-secondary-container': '#202022',
        'light-on-secondary-container': '#F2EEE6',
        'light-tertiary': '#E07A5F',
        'light-on-tertiary': '#16120A',
        'light-surface': '#0B0B0C',
        'light-surface-bright': '#1A1A1C',
        'light-surface-container-lowest': '#141415',
        'light-surface-container-low': '#1A1A1C',
        'light-surface-container': '#212123',
        'light-surface-container-high': '#2B2B2E',
        'light-on-surface': '#F2EEE6',
        'light-on-surface-variant': '#A19C93',
        'light-outline': '#6F6B64',
        'light-outline-variant': '#27272A',
        'light-error': '#F08A7E',
        'light-on-error': '#16120A',
        'light-error-container': '#3B1F1C',
        'light-on-error-container': '#FFDAD6',
        'light-success': '#D9A94E',
        'light-on-success': '#16120A',
      },
      borderRadius: {
        'sm': '8px',
        'DEFAULT': '12px',
        'md': '14px',
        'lg': '20px',
        'xl': '24px',
        'full': '9999px',
      },
      spacing: {
        'gutter-xs': '4px',
        'gutter-sm': '8px',
        'gutter-md': '16px',
        'gutter-lg': '24px',
        'gutter-xl': '32px',
        'section': '40px',
        'page-margin': '32px',
      },
      fontFamily: {
        'brand': ['"Cinzel"', 'serif'],
        'display': ['"Cormorant Garamond"', 'serif'],
        'headline': ['"Inter"', 'sans-serif'],
        'title': ['"Inter"', 'sans-serif'],
        'body': ['"Inter"', 'sans-serif'],
        'label': ['"Inter"', 'sans-serif'],
        'mono': ['"Spline Sans Mono"', 'monospace'],
      },
      fontSize: {
        'display-lg': ['52px', { lineHeight: '56px', letterSpacing: '-0.5px', fontWeight: '600' }],
        'display-lg-mobile': ['36px', { lineHeight: '40px', letterSpacing: '-0.3px', fontWeight: '600' }],
        'display-md': ['36px', { lineHeight: '42px', letterSpacing: '-0.5px', fontWeight: '600' }],
        'display-md-mobile': ['28px', { lineHeight: '34px', letterSpacing: '-0.25px', fontWeight: '600' }],
        'stat-lg': ['36px', { lineHeight: '42px', letterSpacing: '-0.6px', fontWeight: '500' }],
        'stat-md': ['28px', { lineHeight: '34px', letterSpacing: '-0.4px', fontWeight: '500' }],
        'headline-lg': ['30px', { lineHeight: '36px', letterSpacing: '-0.3px', fontWeight: '600' }],
        'headline-md': ['22px', { lineHeight: '28px', letterSpacing: '-0.2px', fontWeight: '500' }],
        'title-lg': ['19px', { lineHeight: '26px', letterSpacing: '-0.1px', fontWeight: '500' }],
        'title-md': ['15px', { lineHeight: '22px', letterSpacing: '0px', fontWeight: '500' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0px', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0px', fontWeight: '400' }],
        'body-sm': ['13px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '500' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.2px', fontWeight: '500' }],
        'label-sm': ['11px', { lineHeight: '14px', letterSpacing: '0.3px', fontWeight: '500' }],
        'mono-md': ['13px', { lineHeight: '18px', letterSpacing: '0px', fontWeight: '500' }],
      },
      boxShadow: {
        'card': '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 18px 40px -18px rgba(0,0,0,0.7)',
        'gold': '0 8px 24px -8px rgba(212,160,74,0.55)',
      },
      transitionDuration: {
        'state-change': '150ms',
        'surface-enter': '240ms',
      },
      transitionTimingFunction: {
        'state-change': 'ease-out',
        'surface-enter': 'cubic-bezier(0.2, 0, 0, 1)',
      },
    },
  },
};
