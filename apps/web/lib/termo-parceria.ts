/**
 * Termo de parceria entre o Back to Base e a igreja, aceito eletronicamente pelo representante legal.
 * MINUTA: precisa ser revisada por advogado e pelo contador antes de qualquer repasse real.
 * Ao mudar o texto, mude também a versão: o aceite guarda a versão que foi lida.
 */
export const VERSAO_TERMO = 'minuta-2026-12';

export const TERMO_PARCERIA: { titulo: string; texto: string }[] = [
  {
    titulo: '1. O que é esta parceria',
    texto:
      'O Back to Base repassa à igreja cadastrada 30% do valor líquido das assinaturas Back to Base+ dos assinantes que escolheram esta igreja. Valor líquido é o valor pago menos os impostos e as taxas do meio de pagamento.',
  },
  {
    titulo: '2. Quem representa a igreja',
    texto:
      'Quem aceita este termo declara ser o representante legal da igreja, conforme o estatuto ou a ata de eleição da diretoria atual, e responde pela veracidade dos dados e dos documentos enviados.',
  },
  {
    titulo: '3. Conta e chave PIX',
    texto:
      'O repasse só é feito para conta corrente e chave PIX de titularidade do CNPJ da igreja. Mudar a conta ou a chave PIX suspende o repasse até uma nova conferência.',
  },
  {
    titulo: '4. Quando o repasse acontece',
    texto:
      'O fechamento é mensal. O repasse é feito até o 10º dia útil do mês seguinte, depois da conferência dos documentos e da titularidade da conta. Enquanto a conferência não termina, o valor fica retido e acumulado, e é pago no primeiro repasse liberado. Valores abaixo do mínimo de repasse acumulam para o mês seguinte. Estornos e cancelamentos são descontados no fechamento seguinte.',
  },
  {
    titulo: '5. Privacidade dos assinantes',
    texto:
      'A igreja vê o número de assinantes que a escolheram e os valores de cada mês. A igreja não recebe nomes, e-mails nem qualquer dado pessoal dos assinantes.',
  },
  {
    titulo: '6. Suspensão',
    texto:
      'O Back to Base pode suspender a igreja da lista em caso de dados incorretos, documentos inválidos ou descumprimento das regras de uso. Os assinantes vinculados são avisados e podem escolher outra igreja.',
  },
  {
    titulo: '7. Fase de simulação',
    texto:
      'Nesta fase o pagamento das assinaturas é apenas simulado: nenhuma cobrança é feita e nenhum repasse em dinheiro acontece. Os valores mostrados servem para demonstrar o funcionamento.',
  },
];
