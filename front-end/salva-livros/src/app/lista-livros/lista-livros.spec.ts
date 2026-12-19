import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Livro } from '../models/livro.model';
import { ListaLivros } from './lista-livros';

const domCasmurro: Livro = {
  id: 1,
  titulo: 'Dom Casmurro',
  autor: 'Machado de Assis',
  categoria: 'Romance',
  editora: 'Editora X',
  isbn: '1111111111111',
  createdAt: '',
  updatedAt: '',
};

const historiaDoBrasil: Livro = {
  id: 2,
  titulo: 'História do Brasil',
  autor: 'Boris Fausto',
  categoria: 'História',
  editora: 'Edusp',
  isbn: '2222222222222',
  createdAt: '',
  updatedAt: '',
};

describe('ListaLivros', () => {
  let fixture: ComponentFixture<ListaLivros>;
  let http: HttpTestingController;
  let tela: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaLivros],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    history.replaceState(null, '');
    vi.restoreAllMocks();
  });

  async function abrir(resposta: Livro[]): Promise<void> {
    fixture = TestBed.createComponent(ListaLivros);
    tela = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    http.expectOne('/livros').flush(resposta);
    await fixture.whenStable();
  }

  function linhas(): string[][] {
    return Array.from(tela.querySelectorAll('tbody tr')).map((linha) =>
      Array.from(linha.querySelectorAll('td[data-label]')).map((celula) => celula.textContent!.trim()),
    );
  }

  async function buscar(termo: string): Promise<void> {
    const campo = tela.querySelector<HTMLInputElement>('#busca')!;
    campo.value = termo;
    campo.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('deve mostrar os dados de cada livro na ordem das colunas', async () => {
    await abrir([domCasmurro, historiaDoBrasil]);

    expect(linhas()).toEqual([
      ['Dom Casmurro', 'Machado de Assis', 'Romance', 'Editora X', '1111111111111'],
      ['História do Brasil', 'Boris Fausto', 'História', 'Edusp', '2222222222222'],
    ]);
  });

  it('deve convidar a cadastrar o primeiro livro quando não há nenhum', async () => {
    await abrir([]);

    expect(tela.textContent).toContain('Nenhum livro cadastrado ainda.');
    expect(tela.querySelector('table')).toBeNull();
  });

  it('deve mostrar erro quando a listagem falha', async () => {
    fixture = TestBed.createComponent(ListaLivros);
    tela = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    http.expectOne('/livros').flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(tela.querySelector('.mensagem-erro')?.textContent).toContain('Erro ao carregar livros.');
  });

  it('deve mostrar a mensagem enviada pelo formulário ao voltar para a lista', async () => {
    history.replaceState({ mensagem: 'Livro cadastrado.' }, '');

    await abrir([domCasmurro]);

    expect(tela.querySelector('.mensagem-sucesso')?.textContent).toContain('Livro cadastrado.');
  });

  describe('busca', () => {
    it('deve ignorar acentos e maiúsculas e filtrar por título', async () => {
      await abrir([domCasmurro, historiaDoBrasil]);

      await buscar('HISTORIA');

      expect(linhas()).toEqual([['História do Brasil', 'Boris Fausto', 'História', 'Edusp', '2222222222222']]);
      expect(tela.querySelector('.contagem')?.textContent).toContain('1 de 2');
    });

    it('deve filtrar por autor e por categoria', async () => {
      await abrir([domCasmurro, historiaDoBrasil]);

      await buscar('machado');
      expect(linhas().map((linha) => linha[0])).toEqual(['Dom Casmurro']);

      await buscar('romance');
      expect(linhas().map((linha) => linha[0])).toEqual(['Dom Casmurro']);
    });

    it('não deve filtrar por editora nem por ISBN', async () => {
      await abrir([domCasmurro, historiaDoBrasil]);

      await buscar('edusp');
      expect(linhas()).toEqual([]);

      await buscar('2222222222222');
      expect(linhas()).toEqual([]);
    });

    it('deve avisar quando nada é encontrado e voltar à lista inteira ao limpar a busca', async () => {
      await abrir([domCasmurro, historiaDoBrasil]);

      await buscar('xyz');
      expect(tela.textContent).toContain('Nenhum livro encontrado para "xyz".');
      expect(tela.querySelector('.contagem')?.textContent).toContain('0 de 2');

      await buscar('');
      expect(linhas().map((linha) => linha[0])).toEqual(['Dom Casmurro', 'História do Brasil']);
    });
  });

  describe('exclusão', () => {
    function botaoExcluirDaLinha(indice: number): HTMLButtonElement {
      return tela.querySelectorAll('tbody tr')[indice].querySelector<HTMLButtonElement>('button')!;
    }

    it('deve excluir o livro escolhido, confirmar na tela e manter os outros', async () => {
      const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
      await abrir([domCasmurro, historiaDoBrasil]);

      botaoExcluirDaLinha(0).click();
      const req = http.expectOne('/livros/1');
      expect(req.request.method).toBe('DELETE');
      req.flush(domCasmurro);
      await fixture.whenStable();

      expect(confirmar).toHaveBeenCalledWith('Excluir "Dom Casmurro"?');
      expect(linhas().map((linha) => linha[0])).toEqual(['História do Brasil']);
      expect(tela.querySelector('.mensagem-sucesso')?.textContent).toContain('"Dom Casmurro" foi excluído.');
    });

    it('não deve excluir quando o usuário cancela a confirmação', async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(false);
      await abrir([domCasmurro, historiaDoBrasil]);

      botaoExcluirDaLinha(0).click();
      await fixture.whenStable();

      http.expectNone('/livros/1');
      expect(linhas().map((linha) => linha[0])).toEqual(['Dom Casmurro', 'História do Brasil']);
    });

    it('deve mostrar erro quando a exclusão falha e não deve dar o livro como excluído', async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      await abrir([domCasmurro]);

      botaoExcluirDaLinha(0).click();
      http.expectOne('/livros/1').flush(null, { status: 500, statusText: 'Server Error' });
      await fixture.whenStable();

      expect(tela.querySelector('.mensagem-erro')?.textContent).toContain('Erro ao excluir o livro.');
      expect(tela.querySelector('.mensagem-sucesso')).toBeNull();
    });
  });
});
