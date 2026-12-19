import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('deve guardar o usuário depois do login', () => {
    auth.login('maria', 'senha-correta').subscribe();

    const req = http.expectOne('/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ login: 'maria', senha: 'senha-correta' });
    req.flush({ login: 'maria' });

    expect(auth.usuario()).toEqual({ login: 'maria' });
  });

  it('não deve guardar usuário quando o login falha', () => {
    auth.login('maria', 'errada').subscribe({ error: () => undefined });

    http.expectOne('/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.usuario()).toBeNull();
  });

  it('deve limpar o usuário no logout', () => {
    auth.usuario.set({ login: 'maria' });

    auth.logout().subscribe();
    http.expectOne('/auth/logout').flush(null);

    expect(auth.usuario()).toBeNull();
  });

  it('deve considerar logado quem tem sessão no servidor', () => {
    let logado: boolean | undefined;
    auth.verificarSessao().subscribe((valor) => (logado = valor));

    http.expectOne('/auth/eu').flush({ login: 'maria' });

    expect(logado).toBe(true);
    expect(auth.usuario()).toEqual({ login: 'maria' });
  });

  it('deve considerar deslogado quando o servidor responde 401', () => {
    let logado: boolean | undefined;
    auth.verificarSessao().subscribe((valor) => (logado = valor));

    http.expectOne('/auth/eu').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(logado).toBe(false);
    expect(auth.usuario()).toBeNull();
  });

  it('não deve consultar o servidor de novo se o usuário já está em memória', () => {
    auth.usuario.set({ login: 'maria' });
    let logado: boolean | undefined;

    auth.verificarSessao().subscribe((valor) => (logado = valor));

    http.expectNone('/auth/eu');
    expect(logado).toBe(true);
  });
});
