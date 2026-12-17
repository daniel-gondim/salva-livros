import { Locator, Page, expect } from '@playwright/test';
import { DadosLivro } from '../fixtures/livro-test-data';

export class ListaLivrosPage {
  constructor(private readonly page: Page) {}

  async ir(): Promise<void> {
    await this.page.goto('/catalogo');
  }

  async irParaNovoLivro(): Promise<void> {
    await this.page.getByRole('link', { name: 'Novo Livro' }).click();
  }

  // Casa pela célula de título exata: o nome acessível da linha concatena
  // todas as células, então filtrar por ele casaria títulos por substring.
  linhaDoLivro(titulo: string): Locator {
    return this.page
      .getByRole('row')
      .filter({ has: this.page.getByRole('cell', { name: titulo, exact: true }) });
  }

  async esperarLivroNaLista(dados: DadosLivro): Promise<void> {
    await expect(this.linhaDoLivro(dados.titulo).getByRole('cell')).toHaveText([
      dados.titulo,
      dados.autor,
      dados.categoria,
      dados.editora,
      dados.isbn,
      /Editar\s*Excluir/,
    ]);
  }

  async irParaEditar(titulo: string): Promise<void> {
    await this.linhaDoLivro(titulo).getByRole('link', { name: 'Editar' }).click();
  }

  async excluir(titulo: string): Promise<void> {
    this.page.once('dialog', (dialog) => dialog.accept());
    await this.linhaDoLivro(titulo).getByRole('button', { name: 'Excluir' }).click();
  }
}
