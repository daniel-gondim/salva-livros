import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { CadastroLivro } from './cadastro-livro';

const dados = {
  titulo: 'Dom Casmurro',
  autor: 'Machado de Assis',
  categoria: 'Romance',
  editora: 'Editora X',
  isbn: '1111111111111',
};

describe('CadastroLivro', () => {
  let fixture: ComponentFixture<CadastroLivro>;
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;
  let tela: HTMLElement;

  // id informado = tela de edição (rota /catalogo/:id/editar); sem id = cadastro.
  async function abrir(id?: string): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [CadastroLivro],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
        },
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(CadastroLivro);
    tela = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  function campo(id: string): HTMLInputElement {
    return tela.querySelector<HTMLInputElement>(`#${id}`)!;
  }

  function preencher(valores: Record<string, string>): void {
    for (const [id, valor] of Object.entries(valores)) {
      campo(id).value = valor;
      campo(id).dispatchEvent(new Event('input'));
    }
  }

  function enviar(): void {
    tela.querySelector('form')!.dispatchEvent(new Event('submit'));
  }

  function valoresDoFormulario(): Record<string, string> {
    return Object.fromEntries(Object.keys(dados).map((id) => [id, campo(id).value]));
  }

  describe('cadastro', () => {
    beforeEach(async () => abrir());

    it('deve enviar os cinco campos digitados e voltar à lista com aviso', async () => {
      preencher(dados);
      enviar();

      const req = http.expectOne('/livros');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(dados);
      req.flush({ id: 1, ...dados });

      expect(navigate).toHaveBeenCalledWith(['/catalogo'], { state: { mensagem: 'Livro cadastrado.' } });
    });

    it('não deve chamar a API e deve apontar os campos obrigatórios vazios', async () => {
      preencher({ editora: 'Editora X' });
      enviar();
      await fixture.whenStable();

      http.expectNone('/livros');
      const erros = Array.from(tela.querySelectorAll('.erro-campo')).map((e) => e.textContent!.trim());
      expect(erros).toEqual(['Informe o título.', 'Informe o autor.', 'Informe a categoria.']);
    });

    it('deve avisar que o ISBN já existe quando o servidor responde 409', async () => {
      preencher(dados);
      enviar();
      http.expectOne('/livros').flush(null, { status: 409, statusText: 'Conflict' });
      await fixture.whenStable();

      const aviso = tela.querySelector('.mensagem-erro')?.textContent;
      expect(aviso).toContain('Já existe um livro com esse ISBN.');
      expect(aviso).not.toContain('campos obrigatórios');
      expect(tela.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(false);
      expect(navigate).not.toHaveBeenCalled();
    });

    it('deve enviar o ISBN em branco quando o campo não é preenchido', async () => {
      preencher({ ...dados, isbn: '' });
      enviar();

      const req = http.expectOne('/livros');
      expect(req.request.body).toEqual({ ...dados, isbn: '' });
      req.flush({ id: 1, ...dados, isbn: null });

      expect(navigate).toHaveBeenCalledWith(['/catalogo'], { state: { mensagem: 'Livro cadastrado.' } });
    });

    it('deve mostrar erro e reabilitar o botão quando o servidor recusa', async () => {
      preencher(dados);
      enviar();
      http.expectOne('/livros').flush(null, { status: 500, statusText: 'Server Error' });
      await fixture.whenStable();

      expect(tela.querySelector('.mensagem-erro')?.textContent).toContain('Não foi possível salvar.');
      expect(tela.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(false);
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('edição', () => {
    it('deve carregar os dados do livro nos campos', async () => {
      await abrir('7');
      http.expectOne('/livros/7').flush({ id: 7, ...dados });
      await fixture.whenStable();

      expect(tela.querySelector('h2')?.textContent).toContain('Editar livro');
      expect(valoresDoFormulario()).toEqual(dados);
    });

    it('deve abrir com o campo ISBN vazio quando o livro não tem ISBN', async () => {
      await abrir('7');
      http.expectOne('/livros/7').flush({ id: 7, ...dados, isbn: null });
      await fixture.whenStable();

      expect(valoresDoFormulario()).toEqual({ ...dados, isbn: '' });
    });

    it('deve abrir com o campo editora vazio quando o livro não tem editora', async () => {
      await abrir('7');
      http.expectOne('/livros/7').flush({ id: 7, ...dados, editora: null });
      await fixture.whenStable();

      expect(valoresDoFormulario()).toEqual({ ...dados, editora: '' });
    });

    it('deve avisar que o ISBN já existe quando a atualização responde 409', async () => {
      await abrir('7');
      http.expectOne('/livros/7').flush({ id: 7, ...dados });
      await fixture.whenStable();

      preencher({ isbn: '9999999999999' });
      enviar();
      http.expectOne('/livros/7').flush(null, { status: 409, statusText: 'Conflict' });
      await fixture.whenStable();

      expect(tela.querySelector('.mensagem-erro')?.textContent).toContain('Já existe um livro com esse ISBN.');
      expect(navigate).not.toHaveBeenCalled();
    });

    it('deve enviar todos os campos no PUT, com o título alterado e o resto preservado', async () => {
      await abrir('7');
      http.expectOne('/livros/7').flush({ id: 7, ...dados });
      await fixture.whenStable();

      preencher({ titulo: 'Dom Casmurro (2ª edição)' });
      enviar();

      const req = http.expectOne('/livros/7');
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({ ...dados, titulo: 'Dom Casmurro (2ª edição)' });
      req.flush({ id: 7, ...dados });

      expect(navigate).toHaveBeenCalledWith(['/catalogo'], { state: { mensagem: 'Livro atualizado.' } });
    });

    it('deve avisar quando o livro não existe', async () => {
      await abrir('99');
      http.expectOne('/livros/99').flush(null, { status: 404, statusText: 'Not Found' });
      await fixture.whenStable();

      expect(tela.querySelector('.mensagem-erro')?.textContent).toContain('Livro não encontrado.');
    });
  });
});
