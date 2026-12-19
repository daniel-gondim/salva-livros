import { APIRequestContext, request } from '@playwright/test';
import { Credenciais, outroUsuarioDeTeste, usuarioDeTeste } from './fixtures/credenciais';
import { PREFIXO_ISBN_E2E, PREFIXO_TITULO_E2E } from './fixtures/livro-test-data';

// O backend sob teste; só mude se ele não estiver na porta padrão.
const API = process.env['E2E_API_URL'] ?? 'http://localhost:8080';

interface LivroCadastrado {
  id: number;
  titulo: string;
  isbn: string | null;
}

async function tokenCsrf(api: APIRequestContext): Promise<string> {
  const { cookies } = await api.storageState();
  const token = cookies.find((c) => c.name === 'XSRF-TOKEN')?.value;
  if (!token) {
    throw new Error('A API não entregou o cookie XSRF-TOKEN.');
  }
  return token;
}

// Entra na API com a conta e apaga os livros criados pela suíte (identificados por
// PREFIXO_ISBN_E2E ou PREFIXO_TITULO_E2E), sem tocar em livros reais que a conta eventualmente tenha.
async function limpar(credenciais: Credenciais): Promise<void> {
  const api = await request.newContext({ baseURL: API });
  // O 401 desta chamada é esperado: ela existe para receber o cookie XSRF-TOKEN.
  await api.get('/auth/eu');
  const login = await api.post('/auth/login', {
    data: { login: credenciais.login, senha: credenciais.senha },
    headers: { 'X-XSRF-TOKEN': await tokenCsrf(api) },
  });
  if (!login.ok()) {
    throw new Error(`Limpeza: não foi possível entrar como "${credenciais.login}" (${login.status()}).`);
  }

  const livros: LivroCadastrado[] = await (await api.get('/livros')).json();
  for (const livro of livros.filter(
    (l) => l.isbn?.startsWith(PREFIXO_ISBN_E2E) || l.titulo.startsWith(PREFIXO_TITULO_E2E),
  )) {
    await api.delete(`/livros/${livro.id}`, { headers: { 'X-XSRF-TOKEN': await tokenCsrf(api) } });
  }

  await api.dispose();
}

// Roda uma vez, depois de todos os testes.
export default async function globalTeardown(): Promise<void> {
  await limpar(usuarioDeTeste());
  await limpar(outroUsuarioDeTeste());
}
