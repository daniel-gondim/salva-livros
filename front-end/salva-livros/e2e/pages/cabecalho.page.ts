import { Locator, Page } from '@playwright/test';

export class CabecalhoPage {
  readonly botaoSair: Locator;

  constructor(private readonly page: Page) {
    this.botaoSair = page.getByRole('button', { name: 'Sair' });
  }

  usuarioLogado(login: string): Locator {
    return this.page.locator('.usuario').filter({ hasText: login });
  }

  async sair(): Promise<void> {
    await this.botaoSair.click();
  }
}
