import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Usuario } from '../models/usuario.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.authUrl;

  readonly usuario = signal<Usuario | null>(null);

  login(login: string, senha: string): Observable<Usuario> {
    return this.http
      .post<Usuario>(`${this.baseUrl}/login`, { login, senha })
      .pipe(tap((usuario) => this.usuario.set(usuario)));
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/logout`, {}).pipe(tap(() => this.usuario.set(null)));
  }

  // Ao recarregar a página o signal começa vazio, mas a sessão do servidor pode continuar
  // valendo: por isso a consulta a /auth/eu. A resposta 401 também entrega o cookie XSRF-TOKEN
  // que o login precisa.
  verificarSessao(): Observable<boolean> {
    if (this.usuario()) {
      return of(true);
    }
    return this.http.get<Usuario>(`${this.baseUrl}/eu`).pipe(
      tap((usuario) => this.usuario.set(usuario)),
      map(() => true),
      catchError(() => {
        this.usuario.set(null);
        return of(false);
      }),
    );
  }
}
