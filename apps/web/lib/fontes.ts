import { Anton, Literata, Outfit, Playfair_Display } from 'next/font/google';

// Baixadas no build e servidas pelo próprio app (funcionam offline).
export const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-outfit',
  display: 'swap',
});
export const anton = Anton({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-anton',
  display: 'swap',
});
export const literata = Literata({
  subsets: ['latin'],
  weight: ['400', '600'],
  style: ['normal', 'italic'],
  variable: '--font-literata',
  display: 'swap',
});
export const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: '500',
  style: 'italic',
  variable: '--font-playfair',
  display: 'swap',
});

export const classesFontes = [
  outfit.variable,
  anton.variable,
  literata.variable,
  playfair.variable,
].join(' ');
