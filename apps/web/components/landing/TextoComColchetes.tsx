/** Mostra palavras entre colchetes (acréscimos dos tradutores) com menos peso. */
export function TextoComColchetes({
  texto,
  palavras = false,
}: {
  texto: string;
  palavras?: boolean;
}) {
  const partes = texto.split(/(\[[^\]]+\])/g).filter(Boolean);
  let n = 0;
  return (
    <>
      {partes.map((p, i) => {
        const colchete = p.startsWith('[');
        if (!palavras)
          return colchete ? (
            <span key={i} className="colchete">
              {p}
            </span>
          ) : (
            <span key={i}>{p}</span>
          );
        return p.split(/(\s+)/).map((w, j) =>
          /^\s+$/.test(w) ? (
            w
          ) : (
            <span
              key={`${i}-${j}`}
              className={`palavra ${colchete ? 'colchete' : ''}`}
              style={{ ['--i' as string]: n++ }}
            >
              {w}
            </span>
          ),
        );
      })}
    </>
  );
}
