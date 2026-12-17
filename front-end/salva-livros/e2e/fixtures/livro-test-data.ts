export interface DadosLivro {
  titulo: string;
  autor: string;
  categoria: string;
  editora: string;
  isbn: string;
}

export function criarDadosLivro(sufixo = ''): DadosLivro {
  const identificador = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  return {
    titulo: `Livro E2E ${identificador}${sufixo}`,
    autor: `Autor E2E${sufixo}`,
    categoria: `Categoria E2E${sufixo}`,
    editora: `Editora E2E${sufixo}`,
    isbn: `isbn-e2e-${identificador}`,
  };
}

// Conteúdo esperado de cada célula da linha do livro na listagem, na ordem das colunas.
export function valoresDaLinha(dados: DadosLivro): (string | RegExp)[] {
  return [dados.titulo, dados.autor, dados.categoria, dados.editora, dados.isbn, /Editar\s*Excluir/];
}
