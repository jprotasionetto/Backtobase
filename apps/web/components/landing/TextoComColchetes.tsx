/** Mostra palavras entre colchetes (acréscimos dos tradutores) com menos peso. */
export function TextoComColchetes({
  texto,
  palavras = false,
  classePalavra = 'palavra',
}: {
  texto: string;
  /** Quebra o texto em palavras numeradas (--i) para revelar uma a uma. */
  palavras?: boolean;
  /** Classe de cada palavra: 'palavra' entra pelo tempo; 'palavra-rolagem' acende ao rolar. */
  classePalavra?: string;
}) {
  const partes = texto.split(/(\[[^\]]+\])/g).filter(Boolean);
  if (!palavras)
    return (
      <>
        {partes.map((p, i) =>
          p.startsWith('[') ? (
            <span key={i} className="colchete">
              {p}
            </span>
          ) : (
            <span key={i}>{p}</span>
          ),
        )}
      </>
    );

  const total = partes.reduce((s, p) => s + p.split(/\s+/).filter(Boolean).length, 0);
  let n = 0;
  return (
    <>
      {partes.map((p, i) => {
        const colchete = p.startsWith('[');
        return p.split(/(\s+)/).map((w, j) => {
          if (w === '' || /^\s+$/.test(w)) return w;
          const k = n++;
          return (
            <span
              key={`${i}-${j}`}
              className={`${classePalavra} ${colchete ? 'colchete' : ''}`}
              style={{
                ['--i' as string]: k,
                ['--p' as string]: total > 1 ? (k / (total - 1)).toFixed(3) : 0,
              }}
            >
              {w}
            </span>
          );
        });
      })}
    </>
  );
}
