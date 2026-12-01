import { Medicao } from '@/components/medicao/Medicao';
import type { Metadata, Viewport } from 'next';
import { classesFontes } from '@/lib/fontes';
import { ProvedorIdioma, SCRIPT_IDIOMA } from '@/lib/i18n';
import { SCRIPT_TEMA } from '@/lib/tema';
import './globals.css';

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'Back to Base: a Bíblia em 1 ano', template: '%s · Back to Base' },
  description:
    'A Bíblia inteira em 365 dias, em dois trilhos: Antigo Testamento todo dia, Novo Testamento e Salmos ao lado. Um estudo para cada leitura. Todo dia, de volta à Base.',
  applicationName: 'Back to Base',
  appleWebApp: { capable: true, title: 'Back to Base', statusBarStyle: 'black-translucent' },
  icons: {
    icon: [{ url: '/brand/favicon/favicon.svg', type: 'image/svg+xml' }, { url: '/favicon.ico' }],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Back to Base · Volte à BASE',
    description: 'A Palavra é a BASE. A BASE é a Palavra. Leia a Bíblia inteira em 365 dias.',
    siteName: 'Back to Base',
    locale: 'pt_BR',
    type: 'website',
    images: [
      {
        url: '/og-a-palavra-e-a-base.jpg',
        width: 1200,
        height: 630,
        alt: 'Porta de madeira entreaberta com luz entrando, e a frase: A Palavra é a BASE. A BASE é a Palavra.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Back to Base · Volte à BASE',
    description: 'A Palavra é a BASE. A BASE é a Palavra. Leia a Bíblia inteira em 365 dias.',
    images: ['/og-a-palavra-e-a-base.jpg'],
  },
};

export const viewport: Viewport = {
  themeColor: '#0A0A0A',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={classesFontes}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_IDIOMA }} />
      </head>
      <body>
        <ProvedorIdioma>{children}</ProvedorIdioma>
        <Medicao />
      </body>
    </html>
  );
}
