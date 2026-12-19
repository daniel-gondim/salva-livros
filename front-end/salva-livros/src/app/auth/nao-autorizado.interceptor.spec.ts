import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { naoAutorizadoInterceptor } from './nao-autorizado.interceptor';

describe('naoAutorizadoInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    navigate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([naoAutorizadoInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate } },
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.usuario.set({ login: 'maria' });
  });

  it('deve voltar ao login quando a API de livros responde 401', () => {
    client.get('/livros').subscribe({ error: () => undefined });

    http.expectOne('/livros').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(navigate).toHaveBeenCalledWith(['/login']);
    expect(auth.usuario()).toBeNull();
  });

  it('não deve redirecionar quando o 401 vem do próprio login', () => {
    client.post('/auth/login', {}).subscribe({ error: () => undefined });

    http.expectOne('/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(navigate).not.toHaveBeenCalled();
    expect(auth.usuario()).toEqual({ login: 'maria' });
  });

  it('não deve redirecionar em outros erros', () => {
    client.get('/livros').subscribe({ error: () => undefined });

    http.expectOne('/livros').flush(null, { status: 500, statusText: 'Server Error' });

    expect(navigate).not.toHaveBeenCalled();
  });
});
