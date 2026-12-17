import { request } from '@playwright/test';
import { PREFIXO_ISBN_E2E } from './fixtures/livro-test-data';

interface LivroCadastrado {
  id: number;
  isbn: string | null;
}

// Roda uma vez, depois de todos os testes: apaga os livros criados pela
// suíte (identificados por PREFIXO_ISBN_E2E), sem tocar nos dados reais.
export default async function globalTeardown(): Promise<void> {
  const api = await request.newContext({ baseURL: 'http://localhost:8080' });
  const livros: LivroCadastrado[] = await (await api.get('/livros')).json();

  for (const livro of livros.filter((l) => l.isbn?.startsWith(PREFIXO_ISBN_E2E))) {
    await api.delete(`/livros/${livro.id}`);
  }

  await api.dispose();
}
