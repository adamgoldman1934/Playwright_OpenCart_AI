import { Locator, Page } from '@playwright/test';

export class RegisterPage {
  constructor(private readonly page: Page) {}

  /** Return the registration heading. */
  heading(): Locator { return this.page.locator('#content').getByRole('heading', { name: 'Register Account', exact: true }); }

  /** Submit a new customer's details. */
  async register(customer: { firstName: string; lastName: string; email: string; telephone: string; password: string }): Promise<void> {
    await this.page.getByPlaceholder('First Name').fill(customer.firstName);
    await this.page.getByPlaceholder('Last Name').fill(customer.lastName);
    await this.page.getByPlaceholder('E-Mail').fill(customer.email);
    await this.page.getByPlaceholder('Telephone').fill(customer.telephone);
    await this.page.getByPlaceholder('Password', { exact: true }).fill(customer.password);
    await this.page.getByPlaceholder('Password Confirm').fill(customer.password);
    await this.page.getByRole('checkbox').check();
    await this.page.getByRole('button', { name: 'Continue' }).click();
  }
}
