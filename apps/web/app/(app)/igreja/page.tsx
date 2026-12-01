'use client';

import { useIdioma } from '@/lib/i18n';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { ListaDestinos } from '@/components/app/Hub';
import { PortaIgreja, TermoConsentimento } from '@/components/app/PortaIgreja';
import { api, NOME_PAPEL, type MinhaIgreja } from '@/lib/igreja';

function Painel({ m, recarregar }: { m: MinhaIgreja; recarregar: () => Promise<void> }) {
  const avisar = useAviso();
  const [contador, setContador] = useState<Awaited<ReturnType<typeof api.contador>>>(null);
  useEffect(() => {
    void api
      .contador()
      .then(setContador)
      .catch(() => setContador(null));
  }, [m.compartilha_leitura]);
  const agir = (f: () => Promise<unknown>, ok: string) =>
    f()
      .then(recarregar)
      .then(() => avisar(ok, 'sucesso'))
      .catch((e: Error) => avisar(e.message, 'erro'));
  return (
    <>
      <p className="mt-4 text-ink-suave">
        {m.igreja.cidade}, {m.igreja.uf} · você entrou como {NOME_PAPEL[m.papel].toLowerCase()}
        {m.igreja.codigo && (
          <>
            {' '}
            · código de convite{' '}
            <strong className="tracking-[0.2em] text-ink">{m.igreja.codigo}</strong>
          </>
        )}
      </p>
      {m.celula?.lembrete_hoje && !m.celula.sou_lider && (
        <p role="status" className="cartao mt-6 border-[var(--btb-gold)] p-5 text-ink">
          Seu líder lembrou: hoje tem leitura.{' '}
          <Link href="/hoje" className="underline underline-offset-4">
            Abrir o plano de hoje
          </Link>
        </p>
      )}
      <ListaDestinos
        itens={[
          {
            href: '/igreja/sermao',
            rotulo: 'Sermão de domingo',
            texto: 'O texto e as anotações da mensagem.',
          },
          {
            href: '/igreja/celula',
            rotulo: 'Minha célula',
            texto: m.celula ? m.celula.nome : 'Entre com o código do seu líder.',
          },
          {
            href: '/igreja/pedidos',
            rotulo: 'Pedidos de oração',
            texto: 'Ore pelos irmãos e compartilhe os seus.',
          },
          ...(m.papel === 'titular'
            ? [
                {
                  href: '/igreja/membros',
                  rotulo: 'Membros e papéis',
                  texto: 'Defina pastores, autores e líderes.',
                },
                {
                  href: '/igreja/repasse',
                  rotulo: 'Repasse à igreja',
                  texto: 'Assinantes que escolheram a igreja e o extrato de cada mês.',
                },
                {
                  href: '/igreja/cadastro',
                  rotulo: 'Cadastro para repasse',
                  texto: 'CNPJ, documentos, conta e chave PIX da igreja.',
                },
              ]
            : []),
        ]}
      />

      {contador && (
        <section
          aria-labelledby="t-contador"
          className="cartao mt-10 flex flex-wrap items-end justify-between gap-4 p-6 sm:p-7"
        >
          <div>
            <h2 id="t-contador" className="rotulo-ouro m-0">
              A igreja neste mês
            </h2>
            <p className="m-0 mt-2">
              <span className="frase text-[3.5rem] leading-none text-ink">
                {contador.capitulos_mes.toLocaleString('pt-BR')}
              </span>{' '}
              <span className="text-ink-suave">capítulos lidos</span>
            </p>
            <p className="m-0 mt-1 text-[0.8125rem] text-ink-muted">
              Soma de {contador.participantes} de {contador.membros} membros que aceitaram
              participar. Ninguém vê a leitura de cada um.
            </p>
          </div>
          <Link href="/igreja/telao" className="botao-secundario">
            Abrir no telão
          </Link>
        </section>
      )}

      <section aria-labelledby="t-priv" className="mt-12 flex flex-col gap-5">
        <h2 id="t-priv" className="frase m-0 text-[2rem] text-ink">
          Sua privacidade
        </h2>
        <TermoConsentimento />
        <label className="flex items-start gap-3 text-ink">
          <input
            type="checkbox"
            checked={m.compartilha_leitura}
            onChange={(e) =>
              void agir(
                () => api.consentir(e.target.checked),
                e.target.checked
                  ? 'A célula passa a ver se você leu hoje.'
                  : 'Sua leitura deixou de ser compartilhada.',
              )
            }
            className="mt-1 h-5 w-5 shrink-0"
          />
          <span>
            Aceito que a minha célula veja se eu li hoje e que a minha leitura entre no contador da
            igreja.
          </span>
        </label>
        <button
          type="button"
          onClick={() => {
            if (
              confirm(
                'Sair da igreja? Seus pedidos de oração e vínculos com a célula serão apagados.',
              )
            )
              void agir(api.sair, 'Você saiu da igreja e os dados compartilhados foram apagados.');
          }}
          className="min-h-11 self-start text-[0.9375rem] text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          Sair da igreja e apagar os dados compartilhados
        </button>
      </section>
    </>
  );
}

export default function Igreja() {
  const { t } = useIdioma();
  return (
    <PortaIgreja arte="igreja" titulo={t('artes.igrejaTitulo')}>
      {(m, recarregar) => <Painel m={m} recarregar={recarregar} />}
    </PortaIgreja>
  );
}
