import { Locator, Page } from '@playwright/test';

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

  celulasDoLivro(titulo: string): Locator {
    return this.linhaDoLivro(titulo).getByRole('cell');
  }

  async irParaEditar(titulo: string): Promise<void> {
    await this.linhaDoLivro(titulo).getByRole('link', { name: 'Editar' }).click();
  }

  async excluir(titulo: string): Promise<void> {
    this.page.once('dialog', (dialog) => dialog.accept());
    await this.linhaDoLivro(titulo).getByRole('button', { name: 'Excluir' }).click();
  }
}
