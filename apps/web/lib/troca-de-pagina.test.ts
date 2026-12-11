import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { encerrarTroca, iniciarTroca } from './troca-de-pagina';

/** Lê o estado como o hook leria, sem React. */
async function estado() {
  const m = await import('./troca-de-pagina');
  return m.lerTroca();
}

describe('troca de página', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    encerrarTroca();
    vi.useRealTimers();
  });

  it('marca o destino na hora e só mostra o esqueleto depois de um instante', async () => {
    iniciarTroca('/biblia');
    expect(await estado()).toEqual({ destino: '/biblia', visivel: false });
    vi.advanceTimersByTime(119);
    expect((await estado())?.visivel).toBe(false);
    vi.advanceTimersByTime(2);
    expect(await estado()).toEqual({ destino: '/biblia', visivel: true });
  });

  it('some quando a rota muda', async () => {
    iniciarTroca('/eu');
    vi.advanceTimersByTime(100);
    encerrarTroca();
    expect(await estado()).toBeNull();
    vi.advanceTimersByTime(10_000);
    expect(await estado()).toBeNull();
  });

  it('desiste sozinha se a navegação não acontecer', async () => {
    iniciarTroca('/igreja');
    vi.advanceTimersByTime(8_001);
    expect(await estado()).toBeNull();
  });

  it('um toque novo substitui o anterior', async () => {
    iniciarTroca('/igreja');
    vi.advanceTimersByTime(100);
    iniciarTroca('/eu');
    expect(await estado()).toEqual({ destino: '/eu', visivel: false });
  });
});
