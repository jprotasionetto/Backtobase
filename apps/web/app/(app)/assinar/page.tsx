'use client';

import { formatarReais } from '@back-to-base/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAviso } from '@/components/app/Avisos';
import { CabecalhoPagina } from '@/components/app/Hub';
import { AvisoSimulacao, EscolhaIgreja } from '@/components/app/RepasseUI';
import { useLeitor } from '@/lib/leitor';
import {
  repasse,
  type ConfigPublica,
  type IgrejaListada,
  type Meio,
  type Plano,
} from '@/lib/repasse';

/** Preços mostrados enquanto a configuração do administrador não chega (ou sem internet). */
const PADRAO: ConfigPublica = {
  parcela_centavos: 1499,
  parcelas: 12,
  avista_centavos: 14990,
  pct_igreja: 30,
};
const CHAVE = 'bb-assinar-escolha';

interface Escolha {
  plano: Plano;
  meio: Meio;
  destino: 'individual' | 'igreja';
  igreja: IgrejaListada | null;
}
function lerEscolha(): Escolha | null {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null') as Escolha | null;
  } catch {
    return null;
  }
}

const OPCAO =
  'cartao flex cursor-pointer items-start gap-3 p-5 has-[:checked]:border-[var(--btb-gold)]';

export default function Assinar() {
  const { pronto, local } = useLeitor();
  const avisar = useAviso();
  const router = useRouter();
  const [cfg, setCfg] = useState<ConfigPublica>(PADRAO);
  const [plano, setPlano] = useState<Plano>('anual_12x');
  const [meioAvista, setMeioAvista] = useState<'pix' | 'cartao'>('pix');
  const [destino, setDestino] = useState<'individual' | 'igreja'>('igreja');
  const [igreja, setIgreja] = useState<IgrejaListada | null>(null);
  const [jaAssina, setJaAssina] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    void repasse
      .config()
      .then((c) => c && setCfg(c))
      .catch(() => undefined);
    const e = lerEscolha();
    if (e) {
      setPlano(e.plano);
      if (e.meio !== 'cartao_recorrente') setMeioAvista(e.meio);
      setDestino(e.destino);
      setIgreja(e.igreja);
    }
  }, []);
  useEffect(() => {
    if (!pronto || local) return;
    void repasse
      .minha()
      .then((m) => setJaAssina(Boolean(m.assinatura)))
      .catch(() => undefined);
  }, [pronto, local]);

  const meio: Meio = plano === 'anual_12x' ? 'cartao_recorrente' : meioAvista;
  const pct = Number(cfg.pct_igreja);
  const totalParcelado = cfg.parcela_centavos * cfg.parcelas;

  function guardar() {
    try {
      sessionStorage.setItem(CHAVE, JSON.stringify({ plano, meio, destino, igreja }));
    } catch {
      // sem sessionStorage a pessoa só escolhe de novo depois de entrar
    }
  }

  async function assinar(e: React.FormEvent) {
    e.preventDefault();
    if (destino === 'igreja' && !igreja)
      return avisar('Escolha uma igreja da lista ou marque Fiel individual.', 'erro');
    setOcupado(true);
    try {
      await repasse.simular(plano, meio, destino === 'igreja' ? (igreja?.id ?? null) : null);
      try {
        sessionStorage.removeItem(CHAVE);
      } catch {
        // nada a limpar
      }
      avisar('Assinatura simulada registrada. Nenhuma cobrança foi feita.', 'sucesso');
      router.push('/assinatura');
    } catch (erro) {
      avisar((erro as Error).message, 'erro');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina
        rotulo="Back to Base+"
        titulo="Leia a Bíblia e apoie a sua igreja."
        texto={`Quem assina o Back to Base+ sustenta a plataforma e destina ${pct}% do valor líquido da assinatura à igreja que escolher.`}
      />
      <div className="mt-6">
        <AvisoSimulacao />
      </div>

      <section aria-labelledby="t-inclui" className="mt-10">
        <h2 id="t-inclui" className="frase m-0 text-[2rem] text-ink">
          O que a assinatura faz
        </h2>
        <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 text-ink-suave">
          <li>
            {pct}% do valor líquido vai para a igreja que você escolher numa lista de igrejas
            cadastradas. Valor líquido é o valor pago menos os impostos e as taxas de pagamento.
          </li>
          <li>O restante sustenta a plataforma: servidores, áudios e novos conteúdos.</li>
          <li>
            Ler a Bíblia, ouvir e acompanhar o seu progresso continuam grátis, com ou sem
            assinatura.
          </li>
        </ul>
      </section>

      {jaAssina ? (
        <section className="cartao mt-10 flex flex-col gap-4 p-6">
          <p className="m-0 text-ink">Você já tem uma assinatura simulada.</p>
          <Link href="/assinatura" className="botao-principal self-start">
            Ver minha assinatura
          </Link>
        </section>
      ) : (
        <form onSubmit={assinar} className="mt-10 flex flex-col gap-10">
          <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
            <legend className="frase mb-4 p-0 text-[2rem] text-ink">Escolha o plano anual</legend>
            <label className={OPCAO}>
              <input
                type="radio"
                name="plano"
                checked={plano === 'anual_12x'}
                onChange={() => setPlano('anual_12x')}
                className="mt-1 h-5 w-5 shrink-0"
              />
              <span>
                <span className="block text-[1.25rem] font-semibold text-ink">
                  {cfg.parcelas}x de {formatarReais(cfg.parcela_centavos)}
                </span>
                <span className="block text-ink-suave">
                  Cartão de crédito recorrente, plano anual. Total de{' '}
                  {formatarReais(totalParcelado)}.
                </span>
              </span>
            </label>
            <label className={OPCAO}>
              <input
                type="radio"
                name="plano"
                checked={plano === 'anual_avista'}
                onChange={() => setPlano('anual_avista')}
                className="mt-1 h-5 w-5 shrink-0"
              />
              <span>
                <span className="block text-[1.25rem] font-semibold text-ink">
                  {formatarReais(cfg.avista_centavos)} à vista
                </span>
                <span className="block text-ink-suave">Plano anual, no PIX ou no cartão.</span>
              </span>
            </label>
            {plano === 'anual_avista' && (
              <fieldset className="m-0 flex flex-wrap gap-x-6 gap-y-2 border-0 p-0 pl-1">
                <legend className="mb-2 p-0 font-semibold text-ink">Forma de pagamento</legend>
                {(
                  [
                    ['pix', 'PIX'],
                    ['cartao', 'Cartão de crédito'],
                  ] as const
                ).map(([v, r]) => (
                  <label key={v} className="flex min-h-11 items-center gap-2 text-ink">
                    <input
                      type="radio"
                      name="meio"
                      checked={meioAvista === v}
                      onChange={() => setMeioAvista(v)}
                      className="h-5 w-5"
                    />
                    {r}
                  </label>
                ))}
              </fieldset>
            )}
          </fieldset>

          <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
            <legend className="frase mb-4 p-0 text-[2rem] text-ink">
              Para onde vai a sua parte
            </legend>
            <label className={OPCAO}>
              <input
                type="radio"
                name="destino"
                checked={destino === 'igreja'}
                onChange={() => setDestino('igreja')}
                className="mt-1 h-5 w-5 shrink-0"
              />
              <span>
                <span className="block font-semibold text-ink">Vincular a uma igreja</span>
                <span className="block text-ink-suave">
                  {pct}% do valor líquido da sua assinatura vai para a igreja escolhida. Você pode
                  trocar de igreja uma vez por mês.
                </span>
              </span>
            </label>
            <label className={OPCAO}>
              <input
                type="radio"
                name="destino"
                checked={destino === 'individual'}
                onChange={() => setDestino('individual')}
                className="mt-1 h-5 w-5 shrink-0"
              />
              <span>
                <span className="block font-semibold text-ink">Fiel individual</span>
                <span className="block text-ink-suave">
                  Assinatura pessoal, sem igreja vinculada. O valor fica com a plataforma e você
                  pode vincular uma igreja depois.
                </span>
              </span>
            </label>
            {destino === 'igreja' && (
              <div className="mt-2">
                <EscolhaIgreja escolhida={igreja} aoEscolher={setIgreja} />
              </div>
            )}
          </fieldset>

          <section aria-labelledby="t-resumo" className="cartao flex flex-col gap-4 p-6">
            <h2 id="t-resumo" className="rotulo-ouro m-0">
              Resumo
            </h2>
            <p className="m-0 text-ink">
              {plano === 'anual_12x'
                ? `${cfg.parcelas}x de ${formatarReais(cfg.parcela_centavos)} no cartão de crédito recorrente`
                : `${formatarReais(cfg.avista_centavos)} à vista no ${meioAvista === 'pix' ? 'PIX' : 'cartão de crédito'}`}
              {' · '}
              {destino === 'igreja'
                ? igreja
                  ? `${pct}% do líquido para ${igreja.nome}`
                  : 'igreja ainda não escolhida'
                : 'Fiel individual'}
            </p>
            <AvisoSimulacao texto="Ao tocar no botão, registramos uma assinatura simulada e o pagamento simulado correspondente. Você pode cancelar a simulação quando quiser." />
            {pronto && local ? (
              <>
                <p className="m-0 text-ink-suave">
                  Para assinar é preciso entrar com o seu e-mail. A sua escolha fica guardada.
                </p>
                <Link
                  href="/entrar?voltar=/assinar"
                  onClick={guardar}
                  className="botao-principal self-start"
                >
                  Entrar para assinar
                </Link>
              </>
            ) : (
              <button
                type="submit"
                disabled={ocupado || !pronto}
                className="botao-principal self-start disabled:opacity-60"
              >
                {ocupado ? 'Registrando…' : 'Assinar (simulação)'}
              </button>
            )}
          </section>
        </form>
      )}
    </main>
  );
}
