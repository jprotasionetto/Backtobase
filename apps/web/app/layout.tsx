import type { Metadata, Viewport } from 'next';
import { classesFontes } from '@/lib/fontes';
import { SCRIPT_TEMA } from '@/lib/tema';
import './globals.css';

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Back to Base: a Bíblia em 1 ano', template: '%s · Back to Base' },
  description:
    'A Bíblia inteira em 365 dias, em dois trilhos: Antigo Testamento todo dia, Novo Testamento e Salmos ao lado. Um estudo para cada leitura. Todo dia, de volta à base.',
  applicationName: 'Back to Base',
  appleWebApp: { capable: true, title: 'Back to Base', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/icone-192.png', apple: '/icons/apple-touch-icon.png' },
  openGraph: {
    title: 'Back to Base: a Bíblia em 1 ano',
    description: 'Todo dia, de volta à base.',
    locale: 'pt_BR',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#0E0C10',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={classesFontes} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
