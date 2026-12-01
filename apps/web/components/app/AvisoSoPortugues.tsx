'use client';

import { usePathname } from 'next/navigation';
import { useIdioma } from '@/lib/i18n';

/**
 * Aviso curto para conteúdo que só existe em português (estudos, devocionais, jornadas,
 * dicionário, enciclopédia, publicações de pastores). Só aparece quando o idioma é inglês;
 * o conteúdo continua sendo mostrado em português logo abaixo.
 */
export function AvisoSoPortugues({ className = '' }: { className?: string }) {
  const { idioma, t } = useIdioma();
  if (idioma === 'pt') return null;
  return (
    <p role="note" className={`text-[0.8125rem] italic text-ink-muted ${className}`}>
      {t('comum.soEmPortugues')}
    </p>
  );
}

/**
 * Telas do app cujo conteúdo (ou a tela inteira) ainda só existe em português. Quando o
 * idioma é inglês, o layout do app mostra o aviso no topo delas. Ao traduzir uma tela que
 * não depende de conteúdo em português, tire o prefixo dela desta lista.
 */
export const ROTAS_SO_EM_PORTUGUES = [
  '/jornadas',
  '/explorar',
  '/seguindo',
  '/igreja',
  '/estudio',
  '/eu',
  '/oracao',
  '/busca',
  '/dicionario',
  '/enciclopedia',
  '/ferramentas',
  '/assinar',
  '/assinatura',
  '/admin',
] as const;

/** Aviso do topo para as rotas da lista acima (usado em app/(app)/layout.tsx). */
export function AvisoDaRota() {
  const rota = usePathname();
  if (!ROTAS_SO_EM_PORTUGUES.some((p) => rota === p || rota.startsWith(`${p}/`))) return null;
  // Fica fora do <main> da página, então ganha a própria área nomeada (leitores de tela).
  return (
    <aside aria-label="Language notice">
      <AvisoSoPortugues className="px-5 pt-3 sm:px-10 md:px-12" />
    </aside>
  );
}
