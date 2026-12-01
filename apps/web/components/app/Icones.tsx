/** Ícones de linha simples (24px, traço 1.75), sem dependência externa. */
type P = { className?: string };
const base = (d: React.ReactNode, c = '') => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    className={c}
  >
    {d}
  </svg>
);
export const IconeInicio = ({ className }: P) =>
  base(
    <>
      <path d="M4 11 12 4l8 7" />
      <path d="M6 10v10h12V10" />
    </>,
    className,
  );
export const IconeLeitura = ({ className }: P) =>
  base(
    <>
      <path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z" />
      <path d="M12 6v13.5" />
    </>,
    className,
  );
export const IconeMapa = ({ className }: P) =>
  base(
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>,
    className,
  );
export const IconeSorteio = ({ className }: P) =>
  base(
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="2.5" />
      <path d="M9 9.5h.01M15 14.5h.01M12 12h.01" strokeWidth="2.5" />
    </>,
    className,
  );
export const IconeBiblia = ({ className }: P) =>
  base(
    <>
      <path d="M6 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6.5A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1-1.5Z" />
      <path d="M11.5 7.5v6M9 10h5" />
    </>,
    className,
  );
export const IconeCheck = ({ className }: P) =>
  base(<path d="m5 12.5 4.5 4.5L19 7.5" />, className);
export const IconeVoltar = ({ className }: P) => base(<path d="m14.5 5-7 7 7 7" />, className);
export const IconeAvancar = ({ className }: P) => base(<path d="m9.5 5 7 7-7 7" />, className);
export const IconeFechar = ({ className }: P) => base(<path d="M6 6l12 12M18 6 6 18" />, className);
export const IconeCopiar = ({ className }: P) =>
  base(
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </>,
    className,
  );
export const IconeCompartilhar = ({ className }: P) =>
  base(
    <>
      <path d="M12 15V4M8 8l4-4 4 4" />
      <path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12" />
    </>,
    className,
  );
export const IconeBusca = ({ className }: P) =>
  base(
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="m20 20-4.5-4.5" />
    </>,
    className,
  );
export const IconeTocar = ({ className }: P) => base(<path d="M8 5.5v13l10.5-6.5z" />, className);
export const IconePausar = ({ className }: P) =>
  base(
    <>
      <path d="M9 5.5v13" />
      <path d="M15 5.5v13" />
    </>,
    className,
  );
export const IconeVoltar15 = ({ className }: P) =>
  base(
    <>
      <path d="M4 12a8 8 0 1 0 2.4-5.7" />
      <path d="M4 4v4h4" />
      <text
        x="12"
        y="15.5"
        textAnchor="middle"
        fontSize="7"
        stroke="none"
        fill="currentColor"
        fontFamily="inherit"
      >
        15
      </text>
    </>,
    className,
  );
export const IconeAvancar30 = ({ className }: P) =>
  base(
    <>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 4v4h-4" />
      <text
        x="12"
        y="15.5"
        textAnchor="middle"
        fontSize="7"
        stroke="none"
        fill="currentColor"
        fontFamily="inherit"
      >
        30
      </text>
    </>,
    className,
  );
export const IconeOuvir = ({ className }: P) =>
  base(
    <>
      <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
      <rect x="3.5" y="14" width="4" height="6" rx="1" />
      <rect x="16.5" y="14" width="4" height="6" rx="1" />
    </>,
    className,
  );
export const IconeJornadas = ({ className }: P) =>
  base(
    <>
      <path d="M4 19c3-1 4-4 7-4s4 3 9 3" />
      <path d="M4 13c3-1 4-4 7-4s4 3 9 3" />
      <circle cx="17" cy="5.5" r="1.6" />
    </>,
    className,
  );
export const IconeIgreja = ({ className }: P) =>
  base(
    <>
      <path d="M12 3v4M10 5h4" />
      <path d="M5 21V12l7-5 7 5v9" />
      <path d="M10 21v-5h4v5" />
    </>,
    className,
  );
export const IconeEu = ({ className }: P) =>
  base(
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1.5-3.8 4.3-5.5 7.5-5.5s6 1.7 7.5 5.5" />
    </>,
    className,
  );
