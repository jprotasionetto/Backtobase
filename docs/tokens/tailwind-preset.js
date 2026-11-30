/** Back to Base: preset do Tailwind transcrito do guia (seção E). Cores semânticas apontam para as variáveis de tokens.css. */
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        base: {
          noite: '#0E0C10',
          papel: '#F7F2E9',
          cartao: '#F3ECDF',
          laranja: { DEFAULT: '#FE5502', profundo: '#C2410C', claro: '#FF7A3D' },
          ambar: '#F28637',
          petroleo: '#0A537D',
          azulnoite: '#05367C',
          teal: { DEFAULT: '#02C99B', escuro: '#007A5E' },
          halo: { laranja: '#E3502D', menta: '#C5DCB1', ceu: '#60ADD8', lilas: '#EABCEB' },
        },
        bg: 'var(--bg)',
        surface: { DEFAULT: 'var(--surface)', 2: 'var(--surface-2)' },
        line: 'var(--border)',
        ink: { DEFAULT: 'var(--text)', muted: 'var(--text-muted)' },
        accent: { DEFAULT: 'var(--accent)', text: 'var(--accent-text)', on: 'var(--on-accent)' },
        success: 'var(--success)',
        info: 'var(--info)',
      },
      fontFamily: {
        ui: ['Outfit', 'system-ui', 'sans-serif'],
        display: ['Anton', '"Bebas Neue"', 'Impact', 'sans-serif'],
        read: ['Literata', 'Georgia', 'serif'],
        accent: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      fontSize: {
        display: ['3.5rem', { lineHeight: '1', letterSpacing: '0' }],
        h1: ['2.25rem', { lineHeight: '1.1', letterSpacing: '-0.01em', fontWeight: '800' }],
        h2: ['1.75rem', { lineHeight: '1.2', letterSpacing: '-0.005em', fontWeight: '700' }],
        h3: ['1.3125rem', { lineHeight: '1.3', fontWeight: '600' }],
        read: ['1.1875rem', { lineHeight: '1.7' }],
        verse: ['1.375rem', { lineHeight: '1.55' }],
        body: ['1rem', { lineHeight: '1.5' }],
        caption: ['0.8125rem', { lineHeight: '1.4', letterSpacing: '0.01em' }],
        eyebrow: ['0.75rem', { lineHeight: '1.2', letterSpacing: '0.12em', fontWeight: '600' }],
        button: ['0.9375rem', { lineHeight: '1', letterSpacing: '0.02em', fontWeight: '600' }],
      },
      borderRadius: { sm: '6px', md: '12px', lg: '20px', pill: '999px' },
      spacing: { 4.5: '18px', 13: '52px', 18: '72px', measure: '66ch' },
      maxWidth: { read: '66ch' },
      boxShadow: {
        card: '0 1px 2px rgb(14 12 16 / 0.06), 0 4px 16px rgb(14 12 16 / 0.06)',
        float: '0 8px 32px rgb(14 12 16 / 0.18)',
        glow: '0 0 0 4px rgb(254 85 2 / 0.18)',
      },
      backgroundImage: {
        halo: 'conic-gradient(from 200deg, #E3502D, #C5DCB1, #60ADD8, #EABCEB, #E3502D)',
        palco: 'radial-gradient(120% 80% at 50% 0%, rgb(254 85 2 / 0.35), transparent 60%), linear-gradient(180deg, #0E0C10, #0E0C10)',
      },
    },
  },
};
