import { Page } from '@playwright/test';

export class HomePage {
  constructor(private readonly page: Page) {}

  /** Open the store. */
  async open(url: string): Promise<void> { await this.page.goto(url); }

  /** Open an option in the account menu. */
  async openAccountOption(option: 'Register' | 'Login' | 'Logout'): Promise<void> {
    await this.page.locator('#top-links').locator('a[title="My Account"]').click();
    await this.page.getByRole('link', { name: option, exact: true }).first().click();
  }

  /** Search for a product from the header. */
  async search(product: string): Promise<void> {
    const search = this.page.getByPlaceholder('Search', { exact: true });
    await search.fill(product);
    await search.press('Enter');
  }
}
