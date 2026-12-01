import { definirArea } from '../traduzir';

/** Páginas institucionais curtas: privacidade, termos e créditos. */
export const institucional = definirArea({
  pt: {
    privacidade: 'Privacidade',
    termos: 'Termos de uso',
    emBreve: 'Em breve.',
    creditosRotulo: 'Créditos e licenças',
    creditosTitulo: 'De onde vêm os dados do app',
    creditosTexto1:
      'O Back to Base usa textos e dados que outras pessoas prepararam e liberaram para uso. Somos gratos a cada uma. Abaixo estão as fontes, a licença de cada uma e a atribuição que ela pede.',
    creditosTexto2:
      'Nada disso é consultado em tempo real: cada conjunto foi baixado uma vez, de uma versão fixa, por um script de importação, e vai junto com o app.',
    revisaoTitulo: 'O que está em revisão',
    revisaoTexto:
      'Os verbetes do Easton e as palavras mais usadas do léxico foram traduzidos para o app e levam o aviso “Tradução em revisão”. As demais definições do léxico e os resumos de pessoas e lugares aparecem no original em inglês. Os verbetes do Dicionário, as coleções e as páginas especiais foram escritos para o app e levam o selo “Em revisão” até serem conferidos.',
    sobre: 'Sobre o Back to Base',
  },
  en: {
    privacidade: 'Privacy',
    termos: 'Terms of use',
    emBreve: 'Coming soon.',
    creditosRotulo: 'Credits and licenses',
    creditosTitulo: 'Where the app’s data comes from',
    creditosTexto1:
      'Back to Base uses texts and data that other people prepared and released for use. We are grateful to each of them. Below are the sources, the license for each one and the attribution it requires.',
    creditosTexto2:
      'None of this is fetched in real time: each data set was downloaded once, from a fixed version, by an import script, and ships with the app.',
    revisaoTitulo: 'What is under review',
    revisaoTexto:
      'The Easton entries and the most frequent lexicon words were translated into Portuguese for the app and carry a “Tradução em revisão” (translation under review) badge. The remaining lexicon definitions and the summaries of people and places appear in the original English. The Dictionary entries, collections and special pages were written for the app in Portuguese and carry an “Em revisão” (under review) badge until they are checked.',
    sobre: 'About Back to Base',
  },
});
