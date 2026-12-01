/** Anel de progresso dourado com um número em Cormorant no centro (referência da tela Hoje). */
export function Anel({
  fracao,
  numero,
  tamanho = 96,
}: {
  fracao: number;
  numero: string | number;
  tamanho?: number;
}) {
  const c = 2 * Math.PI * 42;
  const f = Math.max(0, Math.min(1, fracao));
  const texto = String(numero);
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 100 100" className="shrink-0">
      <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(242 239 232 / 0.15)" strokeWidth="8" />
      <circle
        cx="50"
        cy="50"
        r="42"
        fill="none"
        stroke="var(--btb-gold)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${Math.max(f * c, 3)} ${c}`}
        transform="rotate(-90 50 50)"
        className="transition-[stroke-dasharray] duration-1000"
      />
      <text
        x="50"
        y="61"
        textAnchor="middle"
        fontFamily="var(--btb-font-subtitle)"
        fontStyle="italic"
        fontSize={texto.length > 3 ? 24 : 34}
        fill="var(--text)"
      >
        {texto}
      </text>
    </svg>
  );
}
