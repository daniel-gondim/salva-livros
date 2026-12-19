export interface DadosLivro {
  titulo: string;
  autor: string;
  categoria: string;
  editora: string;
  isbn: string;
}

// Marcam os livros criados pelos testes, para a limpeza no fim da suíte. O título também
// entra porque há testes de livros sem ISBN, que o prefixo do ISBN não alcança.
export const PREFIXO_ISBN_E2E = 'isbn-e2e-';
export const PREFIXO_TITULO_E2E = 'Livro E2E ';

export function criarDadosLivro(sufixo = ''): DadosLivro {
  const identificador = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  return {
    titulo: `${PREFIXO_TITULO_E2E}${identificador}${sufixo}`,
    autor: `Autor E2E${sufixo}`,
    categoria: `Categoria E2E${sufixo}`,
    editora: `Editora E2E${sufixo}`,
    isbn: `${PREFIXO_ISBN_E2E}${identificador}`,
  };
}

// Conteúdo esperado de cada célula da linha do livro na listagem, na ordem das colunas.
export function valoresDaLinha(dados: DadosLivro): (string | RegExp)[] {
  return [dados.titulo, dados.autor, dados.categoria, dados.editora, dados.isbn, /Editar\s*Excluir/];
}
