import { Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  /** Submit customer credentials. */
  async login(email: string, password: string): Promise<void> {
    await this.page.getByPlaceholder('E-Mail Address').fill(email);
    await this.page.getByPlaceholder('Password').fill(password);
    await this.page.getByRole('button', { name: 'Login', exact: true }).click();
  }
}
