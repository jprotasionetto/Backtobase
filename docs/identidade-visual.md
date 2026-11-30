# Identidade visual: Back to Base (Base Church)

Fonte completa: `docs/guia-identidade-visual-base-church.pdf`. Este arquivo resume o que o app deve aplicar. Tokens prontos em `docs/tokens/tokens.css` e `docs/tokens/tailwind-preset.js`. Em caso de dúvida, o PDF manda.

## Nome e voz

- Nome: **Back to Base**: a Bíblia em 1 ano.
- Tagline: "Todo dia, de volta à base." (inglês: "Every day, back to the Word.")
- Assinatura: monograma B da igreja, intacto, ao lado de "BACK TO BASE" em Outfit 800 caixa alta; tagline em Playfair Display itálico.
- Tom: família, caloroso, frases curtas, no máximo um emoji por mensagem. Nunca tom de cobrança ("você está atrasado"). Exemplos para a interface:
  - Ao concluir o dia: "Leitura de hoje feita. O céu celebra cada passo, família."
  - Dia não marcado: "Perdeu um dia? Sem culpa. Volta pra casa e segue a trilha."
  - Progresso: "Dia 120 de 365: a gente chega junto no Apocalipse."
- Sempre mostrar a sigla da versão bíblica em toda passagem: **BLIVRE**.

## Cores

Núcleo: Noite Base #0E0C10, Creme Papel #F7F2E9, Creme Cartão #F3ECDF, Branco, Laranja Base #FE5502.
Apoio: Laranja Profundo #C2410C (texto e links laranja no claro), Laranja Claro #FF7A3D (texto laranja no escuro), Âmbar Palco #F28637, Petróleo #0A537D, Azul Noite #05367C, Teal Oxigênio #02C99B, Teal Escuro #007A5E, Cinza Tinta #6B6570, Cinza Névoa #A49CA6.
Halo do logo (só decorativo): #E3502D, #C5DCB1, #60ADD8, #EABCEB.

Papéis no app:
- Laranja Base: ação principal, barra/anel de progresso, marcação do dia. No máximo 10% da tela. Nunca fundo inteiro em tela de leitura.
- Botão laranja sempre com texto Noite Base (6,0:1). Nunca texto branco em laranja.
- Teal: estado concluído. Petróleo: informação e foco (claro); azul céu #60ADD8 no escuro.
- Não usar cores de sub-marca na interface: lima Oxigênio, vermelho Rede de Mulheres #810517, roxo Base School #6D19F7, amarelo #FFCD01.
- O par AT/NT da página antiga (verde e marrom) sai. Barra de progresso: AT em Laranja Base, NT em Petróleo (claro) ou azul céu (escuro), ou barra única laranja.

Modo claro é o padrão (leitura de dia). Escuro é opção e "cara noturna" das artes da igreja. Oferecer: Claro, Escuro, Automático.

## Tipografia

| Papel | Fonte | Pesos |
|---|---|---|
| Marca e interface | Outfit | 400, 500, 600, 800 |
| Display (números grandes, cabeçalhos curtos em caixa alta) | Anton | 400 |
| Leitura longa (texto bíblico e estudo) | Literata | 400, 400 itálico, 600 |
| Acento elegante ("Dia 47", celebrações) | Playfair Display Italic | 500 |

Hierarquia web: Display 56px Anton; H1 36px Outfit 800; H2 28px 700; H3 21px 600; leitura 19px Literata, entrelinha 1.7 (usuário ajusta 16 a 24px); versículo em destaque 22px Literata itálico; número de versículo 12px Outfit 600 em cinza; interface 16px; legenda 13px; sobrelinha (eyebrow) 12px Outfit 600 caixa alta tracking 0.12em; botão 15px Outfit 600.

Regras: Literata para todo texto bíblico e de estudo, alinhado à esquerda, até 66 caracteres por linha. Anton só em números e cabeçalhos curtos em caixa alta (DIA 247, GÊNESIS), nunca em frases ou minúsculas. Script e Anton nunca em parágrafo.

## Forma e movimento

- Raio 12px em cartões, 999px em pílulas/filtros/tags, 6px em elementos pequenos. Não misturar cantos retos e arredondados no mesmo componente.
- Espaçamento em múltiplos de 4 (4, 8, 12, 16, 24, 32, 48, 64).
- Toque mínimo 44px. Foco visível em Petróleo (claro) ou azul céu (escuro).
- Animações de 150 a 250ms, respeitando `prefers-reduced-motion`.
- Halo iridescente só em celebrações (dia concluído por 1,5s, livro concluído, marco, ano concluído). Nunca como fundo permanente ou atrás de texto.
- Gradiente "palco" (Noite Base com brilho laranja vindo de cima) no topo da página inicial, nos dois modos.

## Telas (seção H do guia)

- **Página inicial:** topo em gradiente palco com sobrelinha "BACK TO BASE · DIA D DE 365", número do dia gigante em Anton 56px, tagline em Playfair 20px; cartão "Leitura de hoje" com as passagens e botão "Começar" (laranja, texto escuro); anel de progresso do ano em laranja; sequência de dias em teal; atalhos para Mapa, Sorteio e (futuro) Áudio. Foto real de culto opcional no topo com gradiente escuro.
- **Leitura do dia com estudo:** cabeçalho fixo com livro e capítulo (Outfit 600) e a sigla BLIVRE; abas Leitura, Estudo, Anotações; texto em coluna única; botão "Marcar como lida" no fim. Literata 19px, 66ch. Número de versículo em Outfit 12px cinza. Grifos em laranja, teal e petróleo a 20% de opacidade. Estudo em cartão Creme Cartão com sobrelinhas (CONTEXTO, APLICAÇÃO, PARA PENSAR). Ao concluir: halo por 1,5s e a frase "Leitura de hoje feita. O céu celebra cada passo, família."
- **Mapa dos 66 livros:** grade por seção (Pentateuco, Históricos, Poéticos, Profetas maiores, Profetas menores, Evangelhos, Atos, Cartas, Apocalipse); cada livro um bloco de raio 12 com a abreviação em Anton (GN, EX, LV); não iniciado só borda, em andamento anel laranja parcial, concluído preenchido em teal com check; contador "23 de 66 livros" em Anton; filtros em pílula; toque abre os capítulos com as mesmas três marcações.
- **Sorteio de passagem:** tela escura de palco, cartão central que gira ao tocar "Sortear"; versículo em Literata itálico 22px entre aspas curvas grandes; referência em Outfit 600 em linha própria, livro por extenso; ações "Ler capítulo" e "Compartilhar" (gera imagem 9:16: fundo escuro, texto centralizado, B no rodapé, "Back to Base" pequeno).
- **Player de áudio:** previsto no guia, mas a Bíblia Livre não tem áudio. Fica fora da Fase 1 (veja o prompt).

## Logo e arquivos

O logo oficial em vetor ainda não foi encontrado (pendência do guia, seção J). Coloque em `docs/marca/` quando receber da liderança:
- [ ] `logo-b.svg` (monograma B no círculo, positivo e negativo)
- [ ] `logo-back-to-base.svg` (assinatura completa, opcional)
- [ ] `icone-1024.png` (ícone do app, fundo sólido)

Regras: usar o B no círculo como ícone do app e assinatura de rodapé. Nunca redesenhar, esticar, girar ou recolorir o B com cores de campanha. Tamanho mínimo 24px (só ícone) e 96px (com wordmark). Respiro: a altura do B em volta do selo.

## Autorização

O logo, o nome Base Church, fotos e frases das legendas pertencem à igreja. Publicar o app com essa marca depende de autorização da liderança. Nada da marca Code Collection entra no app.
