import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Back to Base',
    short_name: 'Back to Base',
    description: 'A Bíblia em 1 ano. Todo dia, de volta à base.',
    lang: 'pt-BR',
    start_url: '/inicio',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    theme_color: '#0E0C10',
    background_color: '#F7F2E9',
    categories: ['books', 'education', 'lifestyle'],
    icons: [
      { src: '/icons/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icone-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/icone-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
