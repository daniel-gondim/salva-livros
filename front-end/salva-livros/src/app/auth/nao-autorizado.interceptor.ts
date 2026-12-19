import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

// Sessão expirada no meio do uso: volta para o login. As chamadas de /auth ficam de fora
// porque o 401 delas é esperado (senha errada, ou ninguém logado ainda).
export const naoAutorizadoInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((erro: unknown) => {
      if (erro instanceof HttpErrorResponse && erro.status === 401 && !req.url.startsWith(environment.authUrl)) {
        auth.usuario.set(null);
        router.navigate(['/login']);
      }
      return throwError(() => erro);
    }),
  );
};
