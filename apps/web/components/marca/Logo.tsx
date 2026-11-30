/**
 * Marca oficial Back to Base (docs/brand). Nunca esticar, girar, recolorir, separar a porta ou mover a soleira.
 * Área de proteção: X = largura da porta = 106/449 da largura do símbolo. Mínimo: símbolo 16 px de altura,
 * logo completa 120 px de largura.
 */
const PORTA = 106 / 449;

/** Símbolo "B com a porta". `altura` em px; `protecao` aplica a margem X em volta. */
export function Simbolo({
  altura = 32,
  protecao = false,
  className = '',
  sempreEscuro = false,
}: {
  altura?: number;
  protecao?: boolean;
  className?: string;
  sempreEscuro?: boolean;
}) {
  const h = Math.max(16, altura);
  const w = (h * 449) / 540;
  const margem = protecao ? w * PORTA : 0;
  return (
    <span
      className={`inline-flex shrink-0 ${sempreEscuro ? 'sempre-escuro' : ''} ${className}`}
      style={{ padding: margem }}
      role="img"
      aria-label="Back to Base"
    >
      { }
      <img
        src="/brand/svg/simbolo-escuro.svg"
        alt=""
        width={w}
        height={h}
        className="logo-escuro"
        draggable={false}
      />
      { }
      <img
        src="/brand/svg/simbolo-claro.svg"
        alt=""
        width={w}
        height={h}
        className="logo-claro"
        draggable={false}
      />
    </span>
  );
}

/** Logo vertical (símbolo + BACK TO BASE + Every day, back to the Word.). Mínimo 120 px; subtítulo legível a partir de 240 px. */
export function LogoVertical({
  largura = 280,
  className = '',
  sempreEscuro = false,
}: {
  largura?: number;
  className?: string;
  sempreEscuro?: boolean;
}) {
  const w = Math.max(120, largura);
  const h = (w * 956.56) / 1167.4;
  return (
    <span
      className={`inline-flex ${sempreEscuro ? 'sempre-escuro' : ''} ${className}`}
      role="img"
      aria-label="Back to Base. Every day, back to the Word."
    >
      { }
      <img
        src="/brand/svg/logo-vertical-escuro.svg"
        alt=""
        width={w}
        height={h}
        className="logo-escuro"
        draggable={false}
      />
      { }
      <img
        src="/brand/svg/logo-vertical-claro.svg"
        alt=""
        width={w}
        height={h}
        className="logo-claro"
        draggable={false}
      />
    </span>
  );
}

/** Assinatura de cabeçalho: símbolo + wordmark oficial (o wordmark só aparece junto do símbolo). */
export function Assinatura({
  className = '',
  sempreEscuro = false,
}: {
  className?: string;
  sempreEscuro?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-3 ${sempreEscuro ? 'sempre-escuro' : ''} ${className}`}
      role="img"
      aria-label="Back to Base"
    >
      { }
      <img
        src="/brand/svg/simbolo-escuro.svg"
        alt=""
        width={23}
        height={28}
        className="logo-escuro"
        draggable={false}
      />
      { }
      <img
        src="/brand/svg/simbolo-claro.svg"
        alt=""
        width={23}
        height={28}
        className="logo-claro"
        draggable={false}
      />
      { }
      <img
        src="/brand/svg/wordmark-escuro.svg"
        alt=""
        width={130}
        height={9}
        className="logo-escuro"
        draggable={false}
      />
      { }
      <img
        src="/brand/svg/wordmark-claro.svg"
        alt=""
        width={130}
        height={9}
        className="logo-claro"
        draggable={false}
      />
    </span>
  );
}

/** Compatibilidade com telas antigas: símbolo pequeno. */
export function Logo({ tamanho = 32, className = '' }: { tamanho?: number; className?: string }) {
  return <Simbolo altura={tamanho} className={className} />;
}
