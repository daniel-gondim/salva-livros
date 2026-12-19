import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(Login);
    fixture.detectChanges();
    // Ao abrir, a tela consulta a sessão (e assim recebe o cookie XSRF-TOKEN).
    http.expectOne('/auth/eu').flush(null, { status: 401, statusText: 'Unauthorized' });
  });

  function entrar(login: string, senha: string): HTMLElement {
    const tela = fixture.nativeElement as HTMLElement;
    const campos = tela.querySelectorAll('input');
    (campos[0] as HTMLInputElement).value = login;
    campos[0].dispatchEvent(new Event('input'));
    (campos[1] as HTMLInputElement).value = senha;
    campos[1].dispatchEvent(new Event('input'));
    (tela.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    return tela;
  }

  it('deve ir para o catálogo depois de entrar', () => {
    entrar('maria', 'senha-correta');

    http.expectOne('/auth/login').flush({ login: 'maria' });

    expect(navigate).toHaveBeenCalledWith(['/catalogo']);
  });

  it('deve mostrar erro de credenciais e permanecer na tela quando a senha está errada', async () => {
    const tela = entrar('maria', 'errada');

    http.expectOne('/auth/login').flush(null, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();

    expect(tela.querySelector('.mensagem-erro')?.textContent).toContain('Login ou senha inválidos.');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('não deve chamar a API com o formulário vazio', () => {
    entrar('', '');

    http.expectNone('/auth/login');
  });
});
