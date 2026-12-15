import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Livro, LivroRequest } from '../models/livro.model';

@Injectable({ providedIn: 'root' })
export class LivroService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  listar(): Observable<Livro[]> {
    return this.http.get<Livro[]>(this.baseUrl);
  }

  buscarPorId(id: number): Observable<Livro> {
    return this.http.get<Livro>(`${this.baseUrl}/${id}`);
  }

  criar(livro: LivroRequest): Observable<Livro> {
    return this.http.post<Livro>(this.baseUrl, livro);
  }

  atualizar(id: number, livro: LivroRequest): Observable<Livro> {
    return this.http.put<Livro>(`${this.baseUrl}/${id}`, livro);
  }

  excluir(id: number): Observable<Livro> {
    return this.http.delete<Livro>(`${this.baseUrl}/${id}`);
  }
}
