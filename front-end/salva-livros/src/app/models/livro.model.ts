export interface LivroRequest {
  titulo: string;
  autor: string;
  categoria: string;
  editora?: string;
  isbn?: string;
}

export interface Livro extends LivroRequest {
  id: number;
  createdAt: string;
  updatedAt: string;
}
