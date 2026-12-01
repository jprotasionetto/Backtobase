import { CabecalhoPagina, ListaDestinos } from '@/components/app/Hub';

export default function Igreja() {
  return (
    <main className="mx-auto max-w-4xl px-5 pb-16 pt-[max(env(safe-area-inset-top),32px)] sm:px-10">
      <CabecalhoPagina
        rotulo="Minha igreja"
        titulo="Juntos na Palavra."
        texto="O que a sua igreja está vivendo nesta semana."
      />
      <ListaDestinos
        itens={[
          {
            href: '/igreja/sermao',
            rotulo: 'Sermão de domingo',
            texto: 'O texto e as anotações da mensagem.',
            emBreve: true,
          },
          {
            href: '/igreja/celula',
            rotulo: 'Minha célula',
            texto: 'A leitura do seu grupo, sem cobrança.',
            emBreve: true,
          },
          {
            href: '/igreja/pedidos',
            rotulo: 'Pedidos de oração',
            texto: 'Ore pelos irmãos e compartilhe os seus.',
            emBreve: true,
          },
        ]}
      />
    </main>
  );
}
