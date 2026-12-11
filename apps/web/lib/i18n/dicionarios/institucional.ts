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
    privContato: 'Dúvidas sobre os seus dados? Escreva para',
    termosAtualizados: 'Última atualização: 11 de dezembro de 2026.',
    termosResumo:
      'Estes termos explicam, em linguagem simples, as regras para usar o Back to Base. Ao criar a sua conta você declara que leu e aceita estes termos e a Política de Privacidade.',
    termosEmpresa: 'O Back to Base é oferecido por {razao}, CNPJ {cnpj}.',
    termosServicoTitulo: '1. O serviço',
    termosServico1:
      'O Back to Base é um aplicativo para ler a Bíblia inteira em 365 dias, com plano de leitura, áudio, estudos, jornadas temáticas, ferramentas de consulta e recursos para igrejas e pastores.',
    termosServico2:
      'Trabalhamos para o app ficar sempre disponível, mas ele pode passar por manutenção, mudar ou ficar fora do ar por algum tempo. Recursos podem ser acrescentados, alterados ou retirados.',
    termosContaTitulo: '2. Conta e cadastro',
    termosConta1:
      'Para usar o app você cria uma conta com dados verdadeiros: nome completo, CPF, e-mail, cidade e estado. Cada CPF pode ter uma única conta, e a conta é pessoal: não a empreste nem a transfira.',
    termosConta2:
      'Você precisa ter 18 anos ou mais. Quem tem menos de 18 só pode usar o app com a autorização e o acompanhamento do pai, da mãe ou do responsável legal, que responde pelo uso.',
    termosConta3:
      'Cuide do acesso ao seu e-mail e da sua senha. O que for feito na sua conta é considerado feito por você. Podemos suspender ou encerrar contas com dados falsos, uso abusivo ou que descumpram estes termos.',
    termosPlanosTitulo: '3. Plano gratuito e Back to Base+',
    termosPlanos1:
      'Ler a Bíblia, ouvir e acompanhar o seu progresso é gratuito. O Back to Base+ é uma assinatura opcional que sustenta a plataforma e apoia a igreja que você escolher.',
    termosPlanos2:
      'Os valores de referência do Back to Base+ são R$ 14,99 por mês no plano anual ou R$ 149,90 à vista. O valor, a forma de pagamento e a data de cada cobrança são sempre informados na tela de assinatura, antes de você confirmar, e é isso que vale. Enquanto a cobrança não estiver ativa no app, nenhuma quantia é cobrada.',
    termosCancelarTitulo: '4. Cancelamento e direito de arrependimento',
    termosCancelar1:
      'Você pode cancelar a assinatura quando quiser, na página Assinatura. O cancelamento encerra as cobranças seguintes, e o que você já pagou continua valendo até o fim do período pago.',
    termosCancelar2:
      'Como a contratação é feita pela internet, você pode desistir em até 7 dias a contar da assinatura, sem precisar explicar o motivo, e receber de volta o valor pago, como garante o artigo 49 do Código de Defesa do Consumidor.',
    termosRepasseTitulo: '5. Repasse à igreja',
    termosRepasse1:
      'Uma parte do valor líquido da sua assinatura é destinada à igreja que você escolher entre as igrejas cadastradas e aprovadas no app. Valor líquido é o valor pago menos os impostos e as taxas do meio de pagamento. O percentual em vigor aparece na tela de assinatura, antes de você confirmar.',
    termosRepasse2:
      'Você pode trocar de igreja ou assinar sem escolher nenhuma. O repasse é feito pelo Back to Base diretamente à igreja, depende de o cadastro dela estar regular e não é doação com recibo em seu nome nem gera benefício fiscal para você.',
    termosConteudoTitulo: '6. Conteúdo publicado por usuários e pastores',
    termosConteudo1:
      'Pedidos de oração, devocionais, estudos, planos e outras publicações são de responsabilidade de quem publica. Ao publicar, você garante que o conteúdo é seu ou que pode usá-lo, e nos autoriza a exibi-lo no app para as pessoas a quem ele se destina.',
    termosConteudo2:
      'Não publique conteúdo ilegal, ofensivo, discriminatório, enganoso, com dados pessoais de outras pessoas, pedidos de dinheiro ou propaganda. Conteúdo pode ser denunciado, e podemos ocultar ou remover publicações e suspender contas que descumpram estas regras.',
    termosConteudo3:
      'O que os pastores e as igrejas publicam expressa a visão deles, não necessariamente a do Back to Base.',
    termosBibliaTitulo: '7. Texto bíblico e licenças',
    termosBiblia1:
      'O texto bíblico e os dados de consulta do app vêm de fontes abertas, cada uma com a sua licença. A marca, o desenho e os conteúdos próprios do Back to Base não podem ser copiados para uso comercial sem autorização.',
    termosBibliaLink: 'Ver créditos e licenças',
    termosLimitesTitulo: '8. O que o app não é',
    termosLimites1:
      'O Back to Base é uma ferramenta de leitura e devoção. Ele não substitui o cuidado da sua igreja e do seu pastor, nem aconselhamento médico, psicológico, jurídico ou financeiro. Em caso de emergência ou de risco à vida, procure ajuda profissional imediatamente.',
    termosLimites2:
      'Estudos, resumos e traduções marcados como "em revisão" podem conter erros. O texto bíblico é sempre a referência.',
    termosResponsabilidadeTitulo: '9. Limitação de responsabilidade',
    termosResponsabilidade1:
      'Fazemos o possível para o app funcionar bem e para guardar os seus dados com segurança, mas não garantimos funcionamento ininterrupto nem livre de erros. Nos limites permitidos pela lei, não respondemos por danos indiretos nem por perdas causadas por falhas de internet, do seu aparelho ou de serviços de terceiros. Nada aqui retira direitos que a lei garante ao consumidor.',
    termosAlteracoesTitulo: '10. Alterações destes termos',
    termosAlteracoes1:
      'Estes termos podem mudar. Quando a mudança for importante, avisaremos no app ou por e-mail antes de ela valer. A data da última atualização fica no topo desta página. Continuar usando o app depois do aviso significa que você aceita a nova versão; se não concordar, você pode encerrar a sua conta.',
    termosLeiTitulo: '11. Lei e foro',
    termosLei1:
      'Estes termos seguem as leis do Brasil. Fica eleito o foro do domicílio do usuário, no Brasil, para resolver qualquer questão sobre eles.',
    termosContatoTitulo: '12. Contato',
    termosContatoEmail: 'Dúvidas, pedidos e reclamações: escreva para',
    termosContatoSemEmail:
      'Os seus dados e a sua assinatura podem ser consultados, corrigidos e encerrados por você mesmo, nas páginas Conta e Assinatura.',
    termosVerPrivacidade: 'Ler a Política de Privacidade',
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
    privContato: 'Questions about your data? Write to',
    termosAtualizados: 'Last updated: December 11, 2026.',
    termosResumo:
      'These terms explain, in plain language, the rules for using Back to Base. By creating your account you state that you have read and accept these terms and the Privacy Policy.',
    termosEmpresa: 'Back to Base is provided by {razao}, CNPJ (Brazilian company number) {cnpj}.',
    termosServicoTitulo: '1. The service',
    termosServico1:
      'Back to Base is an app for reading the whole Bible in 365 days, with a reading plan, audio, studies, themed journeys, reference tools and features for churches and pastors.',
    termosServico2:
      'We work to keep the app available at all times, but it may undergo maintenance, change or be unavailable for a while. Features may be added, changed or removed.',
    termosContaTitulo: '2. Account and sign-up',
    termosConta1:
      'To use the app you create an account with true information: full name, CPF (Brazilian taxpayer number), email, city and state. Each CPF can have only one account, and the account is personal: do not lend or transfer it.',
    termosConta2:
      'You must be 18 or older. Anyone under 18 may only use the app with the permission and supervision of a parent or legal guardian, who is responsible for that use.',
    termosConta3:
      'Take care of access to your email and your password. Whatever is done in your account is considered done by you. We may suspend or close accounts with false information, abusive use or that break these terms.',
    termosPlanosTitulo: '3. Free plan and Back to Base+',
    termosPlanos1:
      'Reading the Bible, listening and tracking your progress are free. Back to Base+ is an optional subscription that sustains the platform and supports the church you choose.',
    termosPlanos2:
      'The reference prices for Back to Base+ are R$ 14.99 per month on the annual plan or R$ 149.90 paid up front. The price, the payment method and the date of each charge are always shown on the subscription screen before you confirm, and that is what applies. While billing is not active in the app, nothing is charged.',
    termosCancelarTitulo: '4. Cancellation and right of withdrawal',
    termosCancelar1:
      'You can cancel your subscription whenever you want, on the Subscription page. Cancelling stops future charges, and what you have already paid remains valid until the end of the paid period.',
    termosCancelar2:
      "Because you subscribe online, you may withdraw within 7 days of subscribing, without giving a reason, and get back the amount paid, as guaranteed by article 49 of Brazil's Consumer Protection Code.",
    termosRepasseTitulo: '5. The share that goes to your church',
    termosRepasse1:
      'Part of the net value of your subscription goes to the church you choose among the churches registered and approved in the app. Net value is the amount paid minus taxes and payment processing fees. The percentage in force is shown on the subscription screen before you confirm.',
    termosRepasse2:
      'You can change churches or subscribe without choosing one. The transfer is made by Back to Base directly to the church, depends on the church keeping its registration in good standing, and is not a donation with a receipt in your name, nor does it give you any tax benefit.',
    termosConteudoTitulo: '6. Content posted by users and pastors',
    termosConteudo1:
      'Prayer requests, devotionals, studies, plans and other posts are the responsibility of whoever posts them. By posting, you confirm that the content is yours or that you may use it, and you allow us to show it in the app to the people it is meant for.',
    termosConteudo2:
      'Do not post content that is illegal, offensive, discriminatory, misleading, that contains other people’s personal data, requests for money or advertising. Content can be reported, and we may hide or remove posts and suspend accounts that break these rules.',
    termosConteudo3:
      'What pastors and churches post expresses their own view, not necessarily that of Back to Base.',
    termosBibliaTitulo: '7. Bible text and licenses',
    termosBiblia1:
      'The Bible text and the reference data in the app come from open sources, each with its own license. The Back to Base brand, design and original content may not be copied for commercial use without permission.',
    termosBibliaLink: 'See credits and licenses',
    termosLimitesTitulo: '8. What the app is not',
    termosLimites1:
      'Back to Base is a reading and devotional tool. It does not replace the care of your church and your pastor, nor medical, psychological, legal or financial advice. In an emergency or if a life is at risk, seek professional help immediately.',
    termosLimites2:
      'Studies, summaries and translations marked as "under review" may contain mistakes. The Bible text is always the reference.',
    termosResponsabilidadeTitulo: '9. Limitation of liability',
    termosResponsabilidade1:
      'We do our best to keep the app working well and your data safe, but we do not guarantee uninterrupted or error-free operation. To the extent the law allows, we are not liable for indirect damages or for losses caused by failures of the internet, your device or third-party services. Nothing here removes rights the law guarantees to consumers.',
    termosAlteracoesTitulo: '10. Changes to these terms',
    termosAlteracoes1:
      'These terms may change. When a change is important, we will let you know in the app or by email before it takes effect. The date of the last update is at the top of this page. Continuing to use the app after the notice means you accept the new version; if you do not agree, you can close your account.',
    termosLeiTitulo: '11. Governing law and venue',
    termosLei1:
      "These terms are governed by the laws of Brazil. The courts of the user's place of residence, in Brazil, are chosen to settle any matter about them.",
    termosContatoTitulo: '12. Contact',
    termosContatoEmail: 'Questions, requests and complaints: write to',
    termosContatoSemEmail:
      'You can view, correct and close your data and your subscription yourself, on the Account and Subscription pages.',
    termosVerPrivacidade: 'Read the Privacy Policy',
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
