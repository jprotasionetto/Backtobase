/**
 * Fotografias realistas geradas por IA para o Back to Base, sem direitos de terceiros,
 * em public/arte como WebP de até 1600 px. Sem legenda de crédito sobre as imagens.
 * Regra teológica: nunca usar imagem que represente Deus Pai como figura humana.
 */
export type IdArte =
  | 'natividade'
  | 'criacao'
  | 'criancas'
  | 'tumulo'
  | 'pedro'
  | 'batista'
  | 'lavapes'
  | 'ressurreicao'
  | 'pentecostes'
  | IdArteLivro;

/** Imagens por livro (lote 1, public/arte/livros): cada uma vale a partir de um capítulo. */
export type IdArteLivro =
  | 'genesis-arca'
  | 'genesis-abraao'
  | 'genesis-jose'
  | 'exodo-sarca'
  | 'exodo-mar-vermelho'
  | 'levitico-tabernaculo'
  | 'numeros-coluna-de-fogo'
  | 'salmos-davi'
  | 'mateus-sermao-do-monte'
  | 'marcos-tempestade'
  | 'lucas-filho-prodigo'
  | 'joao-samaritana';

export interface Arte {
  arquivo: string;
  /** Descrição da cena. */
  cena: string;
  alt: string;
  /** Livro ou evento bíblico associado. */
  evento: string;
  /** Ponto de foco para o recorte (object-position). */
  foco: string;
  largura: number;
  altura: number;
}

const ARTE_BASE = {
  natividade: {
    arquivo: '/arte/natividade.webp',
    cena: 'Maria e José no estábulo, à luz de lamparina',
    alt: 'Maria e José no estábulo de Belém, à luz de uma lamparina, diante do menino Jesus na manjedoura',
    evento: 'O nascimento de Jesus (Mateus 1)',
    foco: '70% 50%',
    largura: 1600,
    altura: 678,
  },
  criacao: {
    arquivo: '/arte/criacao.webp',
    cena: 'Primeira luz sobre as águas e os montes',
    alt: 'Primeira luz do dia sobre as águas e os montes',
    evento: 'A criação (Gênesis 1)',
    foco: '50% 55%',
    largura: 1600,
    altura: 1194,
  },
  criancas: {
    arquivo: '/arte/criancas.webp',
    cena: 'Jesus de costas com as crianças na Galileia',
    alt: 'Jesus, de costas, cercado de crianças numa vila da Galileia',
    evento: 'Deixai vir a mim as crianças (Mateus 19)',
    foco: '45% 40%',
    largura: 1600,
    altura: 1194,
  },
  tumulo: {
    arquivo: '/arte/tumulo.webp',
    cena: 'Pedro e João na entrada do túmulo, luz saindo de dentro',
    alt: 'Pedro e João à entrada do túmulo, iluminados pela luz que sai de dentro',
    evento: 'O túmulo vazio (João 20)',
    foco: '30% 50%',
    largura: 1600,
    altura: 893,
  },
  pedro: {
    arquivo: '/arte/pedro.webp',
    cena: 'Pedro sozinho junto ao fogo, à noite',
    alt: 'Pedro sozinho junto a uma fogueira, à noite',
    evento: 'Pedro junto ao fogo (Lucas 22)',
    foco: '50% 45%',
    largura: 1493,
    altura: 2000,
  },
  batista: {
    arquivo: '/arte/batista.webp',
    cena: 'João Batista no Jordão ao amanhecer',
    alt: 'João Batista pregando no rio Jordão ao amanhecer',
    evento: 'A voz no deserto (Mateus 3)',
    foco: '40% 40%',
    largura: 1493,
    altura: 2000,
  },
  lavapes: {
    arquivo: '/arte/lavapes.webp',
    cena: 'Jesus de costas lavando os pés de um discípulo',
    alt: 'Jesus, de costas, lavando os pés de um discípulo',
    evento: 'O lava-pés (João 13)',
    foco: '40% 55%',
    largura: 1493,
    altura: 2000,
  },
  ressurreicao: {
    arquivo: '/arte/ressurreicao.webp',
    cena: 'Túmulo vazio, pedra removida, luz',
    alt: 'O túmulo vazio, com a pedra removida e luz saindo de dentro',
    evento: 'Ele ressuscitou (Mateus 28)',
    foco: '55% 50%',
    largura: 1493,
    altura: 2000,
  },
  pentecostes: {
    arquivo: '/arte/pentecostes.webp',
    cena: 'Discípulos em oração com línguas de fogo',
    alt: 'Discípulos em oração com línguas de fogo sobre a cabeça',
    evento: 'Pentecostes (Atos 2)',
    foco: '50% 40%',
    largura: 1493,
    altura: 2000,
  },
} satisfies Record<string, Arte>;

/** Lote 1 de imagens por livro (livros.json): livro, a partir de qual capítulo, título e alt. */
const LOTE_LIVROS: { id: IdArteLivro; ab: string; cap: number; titulo: string; alt: string }[] = [
  {
    id: 'genesis-arca',
    ab: 'Gn',
    cap: 8,
    titulo: 'A arca e o arco-íris',
    alt: 'A arca sobre o monte depois do dilúvio, com arco-íris',
  },
  {
    id: 'genesis-abraao',
    ab: 'Gn',
    cap: 15,
    titulo: 'Abraão e as estrelas',
    alt: 'Abraão de costas olhando o céu estrelado sobre o acampamento',
  },
  {
    id: 'genesis-jose',
    ab: 'Gn',
    cap: 41,
    titulo: 'José no Egito',
    alt: 'José num salão de colunas do Egito ao entardecer',
  },
  {
    id: 'exodo-sarca',
    ab: 'Êx',
    cap: 3,
    titulo: 'A sarça ardente',
    alt: 'Moisés ajoelhado descalço diante da sarça em chamas',
  },
  {
    id: 'exodo-mar-vermelho',
    ab: 'Êx',
    cap: 14,
    titulo: 'O Mar Vermelho',
    alt: 'O povo atravessando o mar aberto entre paredes de água',
  },
  {
    id: 'levitico-tabernaculo',
    ab: 'Lv',
    cap: 1,
    titulo: 'O tabernáculo',
    alt: 'O tabernáculo no deserto à noite com o fogo do altar',
  },
  {
    id: 'numeros-coluna-de-fogo',
    ab: 'Nm',
    cap: 9,
    titulo: 'A coluna de fogo',
    alt: 'Coluna de fogo sobre o acampamento de Israel no deserto',
  },
  {
    id: 'salmos-davi',
    ab: 'Sl',
    cap: 23,
    titulo: 'Davi, o pastor',
    alt: 'O jovem Davi tocando lira entre as ovelhas ao entardecer',
  },
  {
    id: 'mateus-sermao-do-monte',
    ab: 'Mt',
    cap: 5,
    titulo: 'O Sermão do Monte',
    alt: 'Jesus de costas ensinando a multidão à beira do mar da Galileia',
  },
  {
    id: 'marcos-tempestade',
    ab: 'Mc',
    cap: 4,
    titulo: 'A tempestade acalmada',
    alt: 'Discípulos no barco enquanto a tempestade se acalma',
  },
  {
    id: 'lucas-filho-prodigo',
    ab: 'Lc',
    cap: 15,
    titulo: 'O filho pródigo',
    alt: 'O pai abraçando o filho que voltou para casa',
  },
  {
    id: 'joao-samaritana',
    ab: 'Jo',
    cap: 4,
    titulo: 'A samaritana',
    alt: 'Jesus e a mulher samaritana junto ao poço',
  },
];

export const ARTE: Record<IdArte, Arte> = {
  ...ARTE_BASE,
  ...(Object.fromEntries(
    LOTE_LIVROS.map((l) => [
      l.id,
      {
        arquivo: `/arte/livros/${l.id}.webp`,
        cena: l.titulo,
        alt: l.alt,
        evento: `${l.titulo} (${l.ab} ${l.cap})`,
        foco: '50% 50%',
        largura: 1600,
        altura: 893,
      },
    ]),
  ) as Record<IdArteLivro, Arte>),
};

/** Cada livro: título curto (topo da tela) e tema (frase que começa em minúscula). Imagem própria quando há. */
export interface Livro {
  titulo: string;
  tema: string;
  /** Imagem do topo quando o livro abre o dia. */
  arte?: IdArte;
  /** Imagem do card do livro (se diferente da do topo). */
  card?: IdArte;
}

export const LIVROS: Record<string, Livro> = {
  Gn: {
    titulo: 'No princípio.',
    tema: 'a criação e as promessas aos patriarcas',
    arte: 'criacao',
  },
  Êx: { titulo: 'O caminho da liberdade.', tema: 'a saída do Egito e a aliança no Sinai' },
  Lv: { titulo: 'Sede santos.', tema: 'a santidade e o perdão no tabernáculo' },
  Nm: { titulo: 'Pelo deserto.', tema: 'a caminhada pelo deserto rumo à promessa' },
  Dt: { titulo: 'Escolhe a vida.', tema: 'a Lei relembrada às portas da terra' },
  Js: { titulo: 'Sê forte.', tema: 'a entrada em Canaã' },
  Jz: { titulo: 'Clamaram ao Senhor.', tema: 'o ciclo de queda e livramento' },
  Rt: { titulo: 'O teu Deus será o meu Deus.', tema: 'a lealdade de Rute e a redenção' },
  '1Sm': { titulo: 'Fala, Senhor.', tema: 'Samuel, Saul e a unção de Davi' },
  '2Sm': { titulo: 'Uma casa para sempre.', tema: 'o reinado de Davi e a promessa do trono' },
  '1Rs': { titulo: 'Sabedoria e templo.', tema: 'Salomão, o templo e o reino dividido' },
  '2Rs': { titulo: 'Até o exílio.', tema: 'os reis, os profetas e o exílio' },
  '1Cr': { titulo: 'Lembra-te.', tema: 'a memória de Davi e o culto' },
  '2Cr': { titulo: 'Se o meu povo orar.', tema: 'os reis de Judá e o templo' },
  Ed: { titulo: 'A volta para casa.', tema: 'o retorno do exílio e o templo reconstruído' },
  Ne: { titulo: 'Levantemos os muros.', tema: 'a reconstrução de Jerusalém' },
  Et: { titulo: 'Para um momento como este.', tema: 'a coragem de Ester' },
  Jó: { titulo: 'Eu sei que o meu Redentor vive.', tema: 'o sofrimento e a soberania de Deus' },
  Sl: { titulo: 'Cantai ao Senhor.', tema: 'a oração e o louvor de Israel' },
  Pv: { titulo: 'O temor do Senhor.', tema: 'a sabedoria para a vida diária' },
  Ec: { titulo: 'Debaixo do sol.', tema: 'o sentido da vida diante de Deus' },
  Ct: { titulo: 'O amor é forte.', tema: 'o amor entre o noivo e a noiva' },
  Is: { titulo: 'Consolai o meu povo.', tema: 'o juízo e a esperança do Messias' },
  Jr: { titulo: 'Uma nova aliança.', tema: 'o profeta chorão e a nova aliança' },
  Lm: { titulo: 'As misericórdias não têm fim.', tema: 'o lamento sobre Jerusalém' },
  Ez: { titulo: 'Ossos secos viverão.', tema: 'a glória de Deus e o coração novo' },
  Dn: { titulo: 'O Deus que reina.', tema: 'a fidelidade no exílio e os reinos' },
  Os: { titulo: 'Amor que busca.', tema: 'o amor fiel de Deus por um povo infiel' },
  Jl: { titulo: 'Derramarei o meu Espírito.', tema: 'o dia do Senhor e o Espírito' },
  Am: { titulo: 'Corra a justiça.', tema: 'a justiça e o culto verdadeiro' },
  Ob: { titulo: 'O reino será do Senhor.', tema: 'o juízo sobre Edom' },
  Jn: { titulo: 'Misericórdia para Nínive.', tema: 'o profeta que fugiu e a graça de Deus' },
  Mq: { titulo: 'Andar humildemente.', tema: 'a justiça, a misericórdia e Belém' },
  Na: { titulo: 'O Senhor é bom.', tema: 'a queda de Nínive' },
  Hc: { titulo: 'O justo viverá pela fé.', tema: 'a pergunta do profeta e a fé' },
  Sf: { titulo: 'Ele se alegrará em ti.', tema: 'o dia do Senhor e a alegria de Deus' },
  Ag: { titulo: 'Considerai o vosso caminho.', tema: 'a reconstrução do templo' },
  Zc: { titulo: 'O teu Rei vem.', tema: 'as visões e o Rei humilde' },
  Ml: { titulo: 'Eu não mudo.', tema: 'a fidelidade de Deus e o mensageiro' },
  Mt: {
    titulo: 'Deus conosco.',
    tema: 'o nascimento e o Reino de Jesus',
    arte: 'natividade',
    card: 'criancas',
  },
  Mc: { titulo: 'O caminho do Senhor.', tema: 'o Servo que veio para servir' },
  Lc: {
    titulo: 'Boas novas de grande alegria.',
    tema: 'o Salvador que busca os perdidos',
  },
  Jo: { titulo: 'O Verbo se fez carne.', tema: 'os sinais e a vida em Jesus' },
  At: {
    titulo: 'Até os confins da terra.',
    tema: 'o Espírito e a igreja em missão',
  },
  Rm: { titulo: 'Justificados pela fé.', tema: 'o evangelho que salva' },
  '1Co': { titulo: 'O maior é o amor.', tema: 'a igreja, os dons e o amor' },
  '2Co': { titulo: 'A minha graça te basta.', tema: 'a força na fraqueza' },
  Gl: { titulo: 'Para a liberdade.', tema: 'a graça e a liberdade em Cristo' },
  Ef: { titulo: 'Pela graça sois salvos.', tema: 'a igreja, corpo de Cristo' },
  Fp: { titulo: 'Alegrai-vos.', tema: 'a alegria em toda circunstância' },
  Cl: { titulo: 'Cristo é tudo.', tema: 'a supremacia de Cristo' },
  '1Ts': { titulo: 'Ele virá.', tema: 'a esperança da volta de Cristo' },
  '2Ts': { titulo: 'Firmes na fé.', tema: 'a perseverança até a volta' },
  '1Tm': { titulo: 'Combate o bom combate.', tema: 'a liderança e a sã doutrina' },
  '2Tm': { titulo: 'Guardei a fé.', tema: 'a Escritura e o último conselho de Paulo' },
  Tt: { titulo: 'A graça se manifestou.', tema: 'a graça que ensina a viver' },
  Fm: { titulo: 'Como irmão amado.', tema: 'o perdão e a reconciliação' },
  Hb: { titulo: 'Olhando para Jesus.', tema: 'Cristo, o sumo sacerdote' },
  Tg: { titulo: 'A fé que age.', tema: 'a fé que se mostra nas obras' },
  '1Pe': { titulo: 'Uma viva esperança.', tema: 'a esperança no sofrimento' },
  '2Pe': { titulo: 'Crescei na graça.', tema: 'a firmeza contra o engano' },
  '1Jo': { titulo: 'Deus é amor.', tema: 'o amor, a luz e a verdade' },
  '2Jo': { titulo: 'Andar na verdade.', tema: 'a verdade e o amor' },
  '3Jo': { titulo: 'Cooperadores da verdade.', tema: 'a hospitalidade cristã' },
  Jd: { titulo: 'Batalhai pela fé.', tema: 'a fé entregue uma vez por todas' },
  Ap: {
    titulo: 'Eis que faço novas todas as coisas.',
    tema: 'a vitória do Cordeiro',
  },
};

const NT = new Set([
  'Mt',
  'Mc',
  'Lc',
  'Jo',
  'At',
  'Rm',
  '1Co',
  '2Co',
  'Gl',
  'Ef',
  'Fp',
  'Cl',
  '1Ts',
  '2Ts',
  '1Tm',
  '2Tm',
  'Tt',
  'Fm',
  'Hb',
  'Tg',
  '1Pe',
  '2Pe',
  '1Jo',
  '2Jo',
  '3Jo',
  'Jd',
  'Ap',
]);
export const ehNovoTestamento = (ab: string) => NT.has(ab);

/**
 * Imagem própria de um capítulo: a do lote por livro que vale a partir dele (até a próxima
 * do mesmo livro); antes da primeira, a imagem do livro (ex.: Gênesis 1 a 7, a criação).
 */
export function arteDoCapitulo(ab: string, cap: number): IdArte | undefined {
  const doLivro = LOTE_LIVROS.filter((l) => l.ab === ab && l.cap <= cap).sort(
    (x, y) => y.cap - x.cap,
  )[0];
  return doLivro?.id ?? LIVROS[ab]?.arte;
}

/**
 * Imagem do topo: a do livro do Antigo Testamento do dia (no capítulo do dia); sem imagem
 * própria, a natividade quando a leitura inclui Mateus 1; senão o túmulo.
 */
export function arteDoTopo(livros: string[], chs: readonly string[] = []): IdArte {
  const at = chs.find((c) => !ehNovoTestamento(c.split('.')[0] ?? ''));
  if (at) {
    const [ab = '', cap = '1'] = at.split('.');
    const propria = arteDoCapitulo(ab, Number(cap));
    if (propria) return propria;
  }
  if (chs.includes('Mt.1')) return 'natividade';
  return LIVROS[livros[0] ?? '']?.arte ?? 'tumulo';
}

/** Imagem do card do livro: a do capítulo; sem ela, a do card, a do livro ou a do testamento. */
export const arteDoLivro = (ab: string, cap?: number): IdArte =>
  (cap
    ? LOTE_LIVROS.filter((l) => l.ab === ab && l.cap <= cap).sort((x, y) => y.cap - x.cap)[0]?.id
    : undefined) ??
  LIVROS[ab]?.card ??
  LIVROS[ab]?.arte ??
  (ehNovoTestamento(ab) ? 'criancas' : 'criacao');

/** Marcos da jornada: liberam ao ler o capítulo. */
export const MARCOS: { id: string; ab: string; cap: number; titulo: string; arte: IdArte }[] = [
  { id: 'Mt.3', ab: 'Mt', cap: 3, titulo: 'A voz no deserto', arte: 'batista' },
  { id: 'Jo.13', ab: 'Jo', cap: 13, titulo: 'O lava-pés', arte: 'lavapes' },
  { id: 'Mt.28', ab: 'Mt', cap: 28, titulo: 'Ele ressuscitou', arte: 'ressurreicao' },
  { id: 'At.2', ab: 'At', cap: 2, titulo: 'Pentecostes', arte: 'pentecostes' },
];
