import { Locator, Page } from '@playwright/test';
import { DadosLivro } from '../fixtures/livro-test-data';

export class CadastroLivroPage {
  readonly campos: Record<keyof DadosLivro, Locator>;

  constructor(private readonly page: Page) {
    this.campos = {
      titulo: page.getByLabel('Título'),
      autor: page.getByLabel('Autor'),
      categoria: page.getByLabel('Categoria'),
      editora: page.getByLabel('Editora'),
      isbn: page.getByLabel('ISBN'),
    };
  }

  async irParaNovoLivro(): Promise<void> {
    await this.page.goto('/catalogo/novo');
  }

  async preencher(dados: Partial<DadosLivro>): Promise<void> {
    for (const campo of Object.keys(this.campos) as (keyof DadosLivro)[]) {
      const valor = dados[campo];
      if (valor !== undefined) {
        await this.campos[campo].fill(valor);
      }
    }
  }

  async salvar(): Promise<void> {
    await this.page.getByRole('button', { name: 'Salvar' }).click();
  }

  async cadastrar(dados: DadosLivro): Promise<void> {
    await this.irParaNovoLivro();
    await this.preencher(dados);
    await this.salvar();
  }
}
