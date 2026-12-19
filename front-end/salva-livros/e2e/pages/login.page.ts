import { Locator, Page } from '@playwright/test';
import { Credenciais } from '../fixtures/credenciais';

export class LoginPage {
  readonly mensagemDeErro: Locator;

  constructor(private readonly page: Page) {
    this.mensagemDeErro = page.getByRole('alert');
  }

  async ir(): Promise<void> {
    await this.page.goto('/login');
  }

  async entrar(credenciais: Credenciais): Promise<void> {
    await this.ir();
    await this.page.getByLabel('Login').fill(credenciais.login);
    await this.page.getByLabel('Senha').fill(credenciais.senha);
    await this.page.getByRole('button', { name: 'Entrar' }).click();
  }
}
