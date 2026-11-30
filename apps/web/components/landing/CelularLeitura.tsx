import { LogoPlaceholder } from '@/components/marca/LogoPlaceholder';

/** Prévia estática da tela de leitura, com o texto real de Gênesis 8. */
export function CelularLeitura({ versos }: { versos: string[] }) {
  return (
    <div
      className="relative mx-auto w-[280px] rounded-[44px] bg-base-noite p-2.5 shadow-float"
      aria-hidden
    >
      <div className="overflow-hidden rounded-[36px] bg-base-papel text-[#1A1619]">
        <div className="flex items-center justify-between border-b border-[#E8E1D5] px-5 pb-3 pt-6">
          <div>
            <p className="font-ui text-[0.9375rem] font-semibold">Gênesis 8</p>
            <p className="text-[0.6875rem] text-[#6B6570]">Dia 4 · Gn 8-9 · Sl 3-4</p>
          </div>
          <span className="rounded-pill border border-[#E8E1D5] px-2 py-0.5 text-[0.625rem] font-semibold tracking-[0.12em]">
            BLIVRE
          </span>
        </div>
        <div className="flex gap-1 px-4 pt-3 text-[0.6875rem] font-semibold">
          <span className="rounded-pill bg-[#1A1619] px-3 py-1 text-base-papel">Leitura</span>
          <span className="px-3 py-1 text-[#6B6570]">Estudo</span>
          <span className="px-3 py-1 text-[#6B6570]">Anotações</span>
        </div>
        <div className="space-y-2 px-5 pb-5 pt-4 font-read text-[0.8125rem] leading-[1.7]">
          {versos.map((v, i) => (
            <p key={i} className={i === 0 ? 'rounded-sm bg-[rgb(254_85_2/0.2)] px-1 -mx-1' : ''}>
              <sup className="mr-1 font-ui text-[0.5625rem] font-semibold text-[#6B6570]">
                {i + 1}
              </sup>
              {v}
            </p>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-[#E8E1D5] px-5 py-3">
          <LogoPlaceholder tamanho={20} className="text-[#6B6570]" />
          <span className="rounded-pill bg-base-laranja px-4 py-2 text-[0.6875rem] font-semibold text-base-noite">
            Marcar como lida
          </span>
        </div>
      </div>
    </div>
  );
}
