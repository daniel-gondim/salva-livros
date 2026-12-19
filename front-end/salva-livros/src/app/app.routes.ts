import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'catalogo', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./login/login').then((m) => m.Login),
  },
  {
    path: 'catalogo',
    canActivate: [authGuard],
    loadComponent: () => import('./lista-livros/lista-livros').then((m) => m.ListaLivros),
  },
  {
    path: 'catalogo/novo',
    canActivate: [authGuard],
    loadComponent: () => import('./cadastro-livro/cadastro-livro').then((m) => m.CadastroLivro),
  },
  {
    path: 'catalogo/:id/editar',
    canActivate: [authGuard],
    loadComponent: () => import('./cadastro-livro/cadastro-livro').then((m) => m.CadastroLivro),
  },
  { path: '**', redirectTo: 'catalogo' },
];
