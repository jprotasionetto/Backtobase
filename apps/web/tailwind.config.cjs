/** Back to Base: cores e fontes da marca (app/marca.css). Componentes usam só os nomes semânticos. */
module.exports = {
  theme: {
    extend: {
      colors: {
        marca: { preto: '#0A0A0A', offwhite: '#F2EFE8', vinho: '#7A1E3A' },
        bg: 'var(--bg)',
        surface: { DEFAULT: 'var(--surface)', 2: 'var(--surface-2)' },
        line: 'var(--border)',
        ink: { DEFAULT: 'var(--text)', muted: 'var(--text-muted)', suave: 'var(--text-soft)' },
        ouro: 'var(--ouro)',
        vinho: 'var(--btb-wine)',
        accent: { DEFAULT: 'var(--accent)', text: 'var(--accent-text)', on: 'var(--on-accent)' },
        detalhe: 'var(--detalhe)',
        success: 'var(--success)',
        info: 'var(--info)',
      },
      fontFamily: {
        ui: ['var(--btb-font-body)'],
        display: ['var(--btb-font-title)'],
        read: ['var(--btb-font-subtitle)'],
        accent: ['var(--btb-font-subtitle)'],
      },
      fontSize: {
        display: ['3.5rem', { lineHeight: '1' }],
        h1: ['2.25rem', { lineHeight: '1.15', fontWeight: '600' }],
        h2: ['1.75rem', { lineHeight: '1.2', fontWeight: '600' }],
        h3: ['1.25rem', { lineHeight: '1.3', fontWeight: '600' }],
        read: ['1.3125rem', { lineHeight: '1.65' }],
        verse: ['1.5rem', { lineHeight: '1.5' }],
        body: ['1rem', { lineHeight: '1.55' }],
        caption: ['0.8125rem', { lineHeight: '1.4' }],
        eyebrow: ['0.6875rem', { lineHeight: '1.2', letterSpacing: '0.25em', fontWeight: '600' }],
      },
      borderRadius: { sm: '12px', md: '20px', lg: '24px', xl: '28px', pill: '999px' },
      maxWidth: { read: '62ch' },
      boxShadow: { card: 'none', float: '0 0 0 1px var(--border)' },
    },
  },
};
