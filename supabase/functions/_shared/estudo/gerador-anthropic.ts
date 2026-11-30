import Anthropic from '@anthropic-ai/sdk';
import { ErroGeracao, type EventoGerador, type GeradorTexto } from './tipos.ts';

/**
 * Gerador com o SDK oficial da Anthropic, em streaming.
 * O modelo vem de ANTHROPIC_MODEL (nunca fixo no código).
 * Fallback no servidor ligado: se o modelo recusar, a API refaz com o modelo recomendado.
 */
export function criarGeradorAnthropic(opcoes: {
  apiKey: string;
  modelo: string;
  fetch?: typeof fetch;
  maxRetries?: number;
}): GeradorTexto {
  const client = new Anthropic({
    apiKey: opcoes.apiKey,
    ...(opcoes.fetch ? { fetch: opcoes.fetch } : {}),
    ...(opcoes.maxRetries !== undefined ? { maxRetries: opcoes.maxRetries } : {}),
  });
  return {
    async *gerar(sistema, usuario, sinal): AsyncGenerator<EventoGerador> {
      try {
        const stream = client.beta.messages.stream(
          {
            model: opcoes.modelo,
            max_tokens: 64000,
            output_config: { effort: 'medium' },
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            system: sistema,
            messages: [{ role: 'user', content: usuario }],
          },
          { signal: sinal },
        );
        for await (const ev of stream) {
          if (ev.type === 'content_block_start' && ev.content_block.type === 'fallback')
            yield { tipo: 'reinicio' };
          if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta')
            yield { tipo: 'delta', texto: ev.delta.text };
        }
        const msg = await stream.finalMessage();
        if (msg.stop_reason === 'refusal') {
          throw new ErroGeracao(
            'Não deu para escrever este estudo agora. Tente de novo mais tarde.',
            'recusa',
            502,
          );
        }
        // Só o texto escrito depois da última troca de modelo vale.
        const ultimoFallback = msg.content.map((b) => b.type).lastIndexOf('fallback');
        const texto = msg.content
          .slice(ultimoFallback + 1)
          .map((b) => (b.type === 'text' ? b.text : ''))
          .join('');
        if (msg.stop_reason === 'max_tokens') {
          throw new ErroGeracao(
            'O estudo ficou longo demais e foi cortado. Tente de novo.',
            'cortado',
            502,
          );
        }
        yield { tipo: 'final', texto, modelo: msg.model };
      } catch (e) {
        throw traduzirErro(e);
      }
    },
  };
}

export function traduzirErro(e: unknown): ErroGeracao {
  if (e instanceof ErroGeracao) return e;
  if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.InternalServerError) {
    return new ErroGeracao(
      'Muita gente estudando agora. Tente de novo em alguns minutos.',
      'ocupado',
      503,
    );
  }
  if (
    e instanceof Anthropic.AuthenticationError ||
    e instanceof Anthropic.PermissionDeniedError ||
    e instanceof Anthropic.NotFoundError
  ) {
    return new ErroGeracao(
      'O serviço de estudos está fora do ar agora. Já estamos olhando.',
      'configuracao',
      500,
    );
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return new ErroGeracao(
      'A conexão com o serviço de estudos caiu. Tente de novo.',
      'conexao',
      503,
    );
  }
  return new ErroGeracao('Não deu para preparar o estudo agora. Tente de novo.', 'falha', 500);
}
