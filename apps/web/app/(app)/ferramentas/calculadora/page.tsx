'use client';

import { CabecalhoArte } from '@/components/app/HeroArte';
import {
  calcularExemplo,
  CATEGORIAS_UNIDADE,
  converterUnidade,
  diariaPadrao,
  DIAS_UTEIS_NO_MES,
  EXEMPLOS_CALCULADORA,
  formatarMedida,
  SALARIO_MINIMO_REAIS,
  unidadePorId,
  unidadesDaCategoria,
  type CategoriaUnidade,
  type Conversao,
  type Unidade,
} from '@back-to-base/core';
import { useState } from 'react';

const PADRAO: Record<CategoriaUnidade, { de: string; para: string }> = {
  comprimento: { de: 'covado', para: 'm' },
  peso: { de: 'talento-peso', para: 'kg' },
  moedas: { de: 'denario', para: 'real' },
  liquidos: { de: 'bato', para: 'l' },
  secos: { de: 'efa', para: 'l-secos' },
};

const numero = (s: string) => {
  // Com vírgula, o ponto é separador de milhar (1.480,5); sem vírgula, o ponto é decimal.
  const t = s.trim().replace(/^R\$\s*/, '');
  const n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return s.trim() && Number.isFinite(n) && n >= 0 ? n : null;
};
// Em português, o plural da unidade começa em 2 (1,5 metro; 2 metros).
const nomeDe = (u: Unidade, valor: number) => (Math.abs(valor) < 2 ? u.nome : u.plural);
const escrever = (u: Unidade, valor: number) =>
  u.id === 'real' ? formatarMedida(valor, true) : `${formatarMedida(valor)} ${nomeDe(u, valor)}`;

/** A unidade de hoje em que o valor de uma medida antiga fica mais fácil de ler. */
function emUnidadeDeHoje(u: Unidade, diaria: number): string {
  const alvo =
    u.categoria === 'comprimento'
      ? u.valor < 1
        ? 'cm'
        : u.valor >= 1000
          ? 'km'
          : 'm'
      : u.categoria === 'peso'
        ? u.valor >= 1000
          ? 'kg'
          : 'g'
        : u.categoria === 'moedas'
          ? 'real'
          : u.categoria === 'liquidos'
            ? 'l'
            : 'l-secos';
  const para = unidadePorId(alvo);
  return para ? escrever(para, converterUnidade(1, u.id, alvo, { diaria }).valor) : '';
}

function Faixa({ c, unidade }: { c: Conversao; unidade: Unidade }) {
  if (c.min === undefined || c.max === undefined) return null;
  return (
    <p className="mt-1 text-[0.875rem] text-ink-suave">
      Os estudiosos divergem: entre {formatarMedida(c.min, unidade.id === 'real')} e{' '}
      {escrever(unidade, c.max)}.
    </p>
  );
}

const campo =
  'min-h-11 w-full rounded-[10px] border border-line bg-surface px-3 text-[1rem] text-ink';
const rotuloCampo = 'mb-1.5 block text-[0.8125rem] font-semibold text-ink-suave';
const chip = (ligado: boolean) =>
  `min-h-11 rounded-full border px-4 text-[0.875rem] font-semibold transition-colors ${ligado ? 'border-ink bg-ink text-bg' : 'border-line text-ink-suave hover:text-ink'}`;

function Opcoes({ categoria }: { categoria: CategoriaUnidade }) {
  const us = unidadesDaCategoria(categoria);
  return (
    <>
      <optgroup label="Da Bíblia">
        {us
          .filter((u) => !u.atual)
          .map((u) => (
            <option key={u.id} value={u.id}>
              {u.nome}
            </option>
          ))}
      </optgroup>
      <optgroup label="De hoje">
        {us
          .filter((u) => u.atual)
          .map((u) => (
            <option key={u.id} value={u.id}>
              {u.nome}
            </option>
          ))}
      </optgroup>
    </>
  );
}

export default function Calculadora() {
  const [categoria, setCategoria] = useState<CategoriaUnidade>('comprimento');
  const [quantidade, setQuantidade] = useState('1');
  const [de, setDe] = useState(PADRAO.comprimento.de);
  const [para, setPara] = useState(PADRAO.comprimento.para);
  const [diariaTexto, setDiariaTexto] = useState('');
  const [exemploId, setExemploId] = useState<string | null>(null);

  const diaria = numero(diariaTexto) || diariaPadrao();
  const q = numero(quantidade);
  const uDe = unidadePorId(de);
  const uPara = unidadePorId(para);
  const resultado =
    q !== null && uDe && uPara && uDe.categoria === uPara.categoria
      ? converterUnidade(q, de, para, { diaria })
      : null;
  const exemplo = EXEMPLOS_CALCULADORA.find((e) => e.id === exemploId) ?? null;

  function mudarCategoria(c: CategoriaUnidade) {
    setCategoria(c);
    setDe(PADRAO[c].de);
    setPara(PADRAO[c].para);
    setQuantidade('1');
  }
  function abrirExemplo(id: string) {
    const e = EXEMPLOS_CALCULADORA.find((x) => x.id === id);
    const m = e?.medidas[0];
    const p = m?.parcelas[0];
    const u = p ? unidadePorId(p.unidade) : undefined;
    if (!e || !m || !p || !u) return;
    // O exemplo também preenche a calculadora, para a pessoa continuar a conta.
    setExemploId(id);
    setCategoria(u.categoria);
    setDe(p.unidade);
    setPara(m.para.at(-1) ?? PADRAO[u.categoria].para);
    setQuantidade(String(p.quantidade));
  }

  return (
    <main>
      <CabecalhoArte
        arte="calculadora"
        rotulo="Ferramentas"
        titulo="Calculadora bíblica"
        texto="Pesos, medidas e moedas da Bíblia no sistema de hoje. Todo valor é aproximado: as medidas antigas mudavam conforme a época e a região."
      />
      <div className="mx-auto max-w-4xl px-5 pb-16 sm:px-10">
        <section aria-labelledby="t-exemplos" className="mt-10">
          <h2 id="t-exemplos" className="sobrelinha text-ink">
            Exemplos em 1 clique
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {EXEMPLOS_CALCULADORA.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  aria-pressed={exemploId === e.id}
                  onClick={() => abrirExemplo(e.id)}
                  className={chip(exemploId === e.id)}
                >
                  {e.titulo}
                </button>
              </li>
            ))}
          </ul>
          <div aria-live="polite">
            {exemplo && (
              <div className="cartao mt-4 p-6 sm:p-8">
                <p className="rotulo-ouro">{exemplo.referencia}</p>
                <h3 className="frase mt-2 text-[1.75rem] leading-tight text-ink">
                  {exemplo.titulo}: {exemplo.texto}
                </h3>
                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                  {calcularExemplo(exemplo, { diaria }).map((m) => (
                    <div key={m.rotulo}>
                      <dt className="text-[0.8125rem] font-semibold text-ink-suave">{m.rotulo}</dt>
                      {m.resultados.map((r) => (
                        <dd
                          key={r.unidade.id}
                          className="mt-1 text-[1.25rem] font-semibold text-ink"
                        >
                          cerca de{' '}
                          {r.ate
                            ? `${formatarMedida(r.de.valor, r.unidade.id === 'real')} a ${escrever(r.unidade, r.ate.valor)}`
                            : escrever(r.unidade, r.de.valor)}
                        </dd>
                      ))}
                    </div>
                  ))}
                </dl>
                {exemplo.nota && (
                  <p className="mt-4 text-[0.875rem] text-ink-suave">{exemplo.nota}</p>
                )}
                <p className="mt-4 text-[0.8125rem] text-ink-suave">Valor aproximado.</p>
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="t-converter" className="mt-12">
          <h2 id="t-converter" className="sobrelinha text-ink">
            Converter
          </h2>
          <div role="group" aria-label="Categoria" className="mt-4 flex flex-wrap gap-2">
            {CATEGORIAS_UNIDADE.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={categoria === c.id}
                onClick={() => mudarCategoria(c.id)}
                className={chip(categoria === c.id)}
              >
                {c.nome}
              </button>
            ))}
          </div>

          <form
            className="cartao mt-4 grid gap-4 p-6 sm:grid-cols-[1fr_1.4fr_auto_1.4fr] sm:items-end sm:p-8"
            onSubmit={(ev) => ev.preventDefault()}
          >
            <div>
              <label htmlFor="calc-1" className={rotuloCampo}>
                Quantidade
              </label>
              <input
                id="calc-1"
                className={campo}
                inputMode="decimal"
                value={quantidade}
                onChange={(ev) => setQuantidade(ev.target.value)}
              />
            </div>
            <div>
              <label htmlFor="calc-2" className={rotuloCampo}>
                De
              </label>
              <select
                id="calc-2"
                className={campo}
                value={de}
                onChange={(ev) => setDe(ev.target.value)}
              >
                <Opcoes categoria={categoria} />
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setDe(para);
                setPara(de);
              }}
              className="min-h-11 rounded-full border border-line px-4 text-[0.875rem] font-semibold text-ink hover:border-ink-muted"
            >
              Inverter
            </button>
            <div>
              <label htmlFor="calc-3" className={rotuloCampo}>
                Para
              </label>
              <select
                id="calc-3"
                className={campo}
                value={para}
                onChange={(ev) => setPara(ev.target.value)}
              >
                <Opcoes categoria={categoria} />
              </select>
            </div>

            {categoria === 'moedas' && (
              <div className="sm:col-span-4">
                <label htmlFor="calc-4" className={rotuloCampo}>
                  Sua diária em reais (opcional)
                </label>
                <input
                  id="calc-4"
                  className={`${campo} sm:max-w-[240px]`}
                  inputMode="decimal"
                  placeholder={formatarMedida(diariaPadrao(), true)}
                  value={diariaTexto}
                  onChange={(ev) => setDiariaTexto(ev.target.value)}
                />
                <span className="mt-2 block text-[0.8125rem] text-ink-suave">
                  Um denário era o pagamento de um dia de trabalho. Sem a sua diária, a conta usa o
                  salário mínimo ({formatarMedida(SALARIO_MINIMO_REAIS, true)}) dividido por{' '}
                  {DIAS_UTEIS_NO_MES} dias úteis: {formatarMedida(diariaPadrao(), true)} por dia.
                </span>
              </div>
            )}

            <div
              aria-live="polite"
              className="border-t border-line pt-5 sm:col-span-4"
              data-teste="resultado"
            >
              {resultado && uDe && uPara && q !== null ? (
                <>
                  <p className="rotulo-ouro">Valor aproximado</p>
                  <p className="mt-2 text-[0.9375rem] text-ink-suave">{escrever(uDe, q)} =</p>
                  <p className="frase text-[2.25rem] leading-tight text-ink">
                    cerca de {escrever(uPara, resultado.valor)}
                  </p>
                  <Faixa c={resultado} unidade={uPara} />
                </>
              ) : (
                <p className="text-ink-suave">Digite uma quantidade para converter.</p>
              )}
            </div>
          </form>
        </section>

        <section aria-labelledby="t-unidades" className="mt-12">
          <h2 id="t-unidades" className="sobrelinha text-ink">
            {CATEGORIAS_UNIDADE.find((c) => c.id === categoria)?.nome}: unidades da Bíblia
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {unidadesDaCategoria(categoria)
              .filter((u) => !u.atual)
              .map((u) => (
                <li key={u.id} className="cartao p-5">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold text-ink">{u.nome}</span>
                    <span className="text-[0.8125rem] italic text-ink-suave">{u.original}</span>
                  </p>
                  <p className="mt-1 text-ink">cerca de {emUnidadeDeHoje(u, diaria)}</p>
                  <p className="mt-1 text-[0.8125rem] text-ink-suave">
                    {u.nota ? `${u.nota} ` : ''}
                    {u.exemplo}
                  </p>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
