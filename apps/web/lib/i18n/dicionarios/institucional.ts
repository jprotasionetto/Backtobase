import { definirArea } from '../traduzir';

/** Páginas institucionais curtas: privacidade, termos e créditos. */
export const institucional = definirArea({
  pt: {
    privacidade: 'Privacidade',
    termos: 'Termos de uso',
    privAtualizada: 'Atualizada em dezembro de 2026.',
    privResumo:
      'O Back to Base guarda o mínimo necessário para o app funcionar e para a sua conta ser só sua. Esta página explica quais dados pedimos, para quê e como você controla tudo.',
    privColetaTitulo: 'O que coletamos',
    privColeta1:
      'Para criar a sua conta pedimos nome completo, CPF, e-mail, cidade e estado. Se você criar uma senha, ela fica guardada de forma cifrada e nós não conseguimos lê-la. Se você entrar com Google ou Apple, recebemos deles o seu nome e o seu e-mail.',
    privColeta2:
      'Guardamos também o que você faz no app, para ele funcionar: capítulos lidos, data de início do plano, destaques, anotações, diário de oração e preferências como tema e tamanho da letra.',
    privUsoTitulo: 'Para que usamos',
    privUso1:
      'O nome completo, o CPF e o e-mail servem para identificar a sua conta, impedir contas duplicadas e, no Back to Base+, vincular a assinatura e o repasse à igreja que você escolher.',
    privUso2:
      'A cidade e o estado servem para estatística agregada por região (quantas pessoas leem em cada lugar, nunca quem) e para ajudar você a encontrar igrejas próximas. O e-mail também é usado para enviar o código de acesso. Não vendemos os seus dados e não os usamos para publicidade de terceiros.',
    privCompartilhaTitulo: 'Com quem compartilhamos',
    privCompartilha1:
      'O seu CPF não é compartilhado com igrejas, pastores nem outros usuários, e não aparece em nenhuma lista ou painel. Na sua Conta ele aparece mascarado, só para você. A sua cidade e o seu estado também não aparecem ligados ao seu nome para ninguém.',
    privCompartilha2:
      'Anotações, diário, destaques e a sua leitura individual também não aparecem para a igreja nem para o pastor: os painéis mostram só números.',
    privCompartilha3:
      'Usamos empresas que hospedam o app e o banco de dados (Vercel e Supabase) e um serviço de envio de e-mails. Elas tratam os dados apenas para prestar esse serviço.',
    privDireitosTitulo: 'Seus direitos e como pedir a exclusão',
    privDireitos1:
      'Na página Conta você pode ver e corrigir o seu nome, a sua cidade e o seu estado, criar ou trocar a senha, baixar uma cópia de tudo ("Exportar meus dados") e pedir a exclusão da conta ("Pedir a exclusão da minha conta").',
    privDireitos2:
      'Depois do pedido, a conta e os dados pessoais são apagados pela nossa equipe, dentro dos prazos da Lei Geral de Proteção de Dados (LGPD), salvo o que a lei mandar guardar.',
    privIrParaConta: 'Abrir a minha Conta',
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
    privAtualizada: 'Updated December 2026.',
    privResumo:
      'Back to Base keeps the minimum needed for the app to work and for your account to be yours alone. This page explains which data we ask for, why, and how you stay in control.',
    privColetaTitulo: 'What we collect',
    privColeta1:
      'To create your account we ask for your full name, CPF (Brazilian taxpayer number), email, city and state. If you create a password, it is stored encrypted and we cannot read it. If you sign in with Google or Apple, we receive your name and email from them.',
    privColeta2:
      'We also store what you do in the app so that it works: chapters read, your plan start date, highlights, notes, prayer journal and preferences such as theme and font size.',
    privUsoTitulo: 'How we use it',
    privUso1:
      'Your full name, CPF and email are used to identify your account, prevent duplicate accounts and, in Back to Base+, link your subscription and the share that goes to the church you choose.',
    privUso2:
      'Your city and state are used for aggregate statistics by region (how many people read in each place, never who) and to help you find churches nearby. Your email is also used to send your sign-in code. We do not sell your data or use it for third-party advertising.',
    privCompartilhaTitulo: 'Who we share it with',
    privCompartilha1:
      'Your CPF is not shared with churches, pastors or other users, and it does not appear in any list or dashboard. In your Account it is shown masked, only to you. Your city and state are not shown linked to your name to anyone either.',
    privCompartilha2:
      'Your notes, journal, highlights and individual reading are not shown to your church or pastor either: dashboards show numbers only.',
    privCompartilha3:
      'We use companies that host the app and the database (Vercel and Supabase) and an email delivery service. They process the data only to provide that service.',
    privDireitosTitulo: 'Your rights and how to request deletion',
    privDireitos1:
      'On the Account page you can view and correct your name, city and state, create or change your password, download a copy of everything ("Export my data") and request deletion of your account ("Ask to delete my account").',
    privDireitos2:
      "After the request, your account and personal data are erased by our team, within the time limits of Brazil's General Data Protection Law (LGPD), except for what the law requires us to keep.",
    privIrParaConta: 'Open my Account',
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
