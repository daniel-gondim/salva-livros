import { APIRequestContext } from '@playwright/test';

export interface LivroDaApi {
  id: number;
  titulo: string;
  autor: string;
  categoria: string;
  editora: string | null;
  isbn: string | null;
}

// Lista os livros do usuário logado na sessão do `request` (por exemplo, `page.request`, que divide
// os cookies da página). Serve para afirmar a ausência de um livro olhando os dados que o servidor
// devolve, e não só o que a tela mostra: uma listagem quebrada e vazia faria a checagem na tela passar.
// Ao procurar um livro, compare só `titulo` e `isbn`, que são únicos por teste: autor, categoria e editora
// se repetem entre testes paralelos e dariam falso positivo.
export async function livrosDaApi(request: APIRequestContext): Promise<LivroDaApi[]> {
  const resposta = await request.get('/livros');
  if (!resposta.ok()) {
    throw new Error(`GET /livros respondeu ${resposta.status()}.`);
  }
  return resposta.json();
}
