/** Preset do guia (docs/tokens) + fontes do next/font (variáveis CSS). */
module.exports = {
  presets: [require('../../docs/tokens/tailwind-preset.js')],
  theme: {
    extend: {
      fontFamily: {
        ui: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        display: ['var(--font-anton)', 'Impact', 'sans-serif'],
        read: ['var(--font-literata)', 'Georgia', 'serif'],
        accent: ['var(--font-playfair)', 'Georgia', 'serif'],
      },
    },
  },
};
