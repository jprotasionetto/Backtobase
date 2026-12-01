import { CabecalhoPagina, ListaDestinos } from '@/components/app/Hub';
import { FERRAMENTAS } from '@/lib/ferramentas';

export default function Ferramentas() {
  return (
    <main className="mx-auto max-w-4xl px-5 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina
        rotulo="Ferramentas"
        titulo="Para ir mais fundo."
        texto="Ferramentas para estudar e compartilhar a Palavra."
      />
      <ListaDestinos itens={[...FERRAMENTAS]} />
    </main>
  );
}
