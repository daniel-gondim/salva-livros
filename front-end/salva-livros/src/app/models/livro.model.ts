export interface LivroRequest {
  titulo: string;
  autor: string;
  categoria: string;
  editora?: string | null;
  // Livro sem ISBN volta da API como null; no envio, "" também vale como "sem ISBN".
  isbn?: string | null;
}

export interface Livro extends LivroRequest {
  id: number;
  createdAt: string;
  updatedAt: string;
}
