import { Page } from '@playwright/test';
import { DadosLivro } from '../fixtures/livro-test-data';

export class CadastroLivroPage {
  constructor(private readonly page: Page) {}

  async irParaNovoLivro(): Promise<void> {
    await this.page.goto('/catalogo/novo');
  }

  async preencher(dados: Partial<DadosLivro>): Promise<void> {
    if (dados.titulo !== undefined) {
      await this.page.getByLabel('Título').fill(dados.titulo);
    }
    if (dados.autor !== undefined) {
      await this.page.getByLabel('Autor').fill(dados.autor);
    }
    if (dados.categoria !== undefined) {
      await this.page.getByLabel('Categoria').fill(dados.categoria);
    }
    if (dados.editora !== undefined) {
      await this.page.getByLabel('Editora').fill(dados.editora);
    }
    if (dados.isbn !== undefined) {
      await this.page.getByLabel('ISBN').fill(dados.isbn);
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
