import { Cormorant_Garamond, Inter, Montserrat } from 'next/font/google';

// Fontes da marca, baixadas no build e servidas pelo próprio app (funcionam offline).
export const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-montserrat',
  display: 'swap',
});
export const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});
export const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

export const classesFontes = [montserrat.variable, cormorant.variable, inter.variable].join(' ');
