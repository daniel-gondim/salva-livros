import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'catalogo', pathMatch: 'full' },
  {
    path: 'catalogo',
    loadComponent: () => import('./lista-livros/lista-livros').then((m) => m.ListaLivros),
  },
  {
    path: 'catalogo/novo',
    loadComponent: () => import('./cadastro-livro/cadastro-livro').then((m) => m.CadastroLivro),
  },
  {
    path: 'catalogo/:id/editar',
    loadComponent: () => import('./cadastro-livro/cadastro-livro').then((m) => m.CadastroLivro),
  },
  { path: '**', redirectTo: 'catalogo' },
];
