import { Locator, Page } from '@playwright/test';
import { HomePage } from './HomePage';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';

export class AccountPage {
  constructor(private readonly page: Page) {}

  /** Open an account menu option. */
  async openOption(option: 'Register' | 'Login' | 'Logout'): Promise<void> {
    await new HomePage(this.page).openAccountOption(option);
  }

  /** Submit a new customer's registration details. */
  async register(customer: { firstName: string; lastName: string; email: string; telephone: string; password: string }): Promise<void> {
    await new RegisterPage(this.page).register(customer);
  }

  /** Submit existing credentials. */
  async login(email: string, password: string): Promise<void> {
    await new LoginPage(this.page).login(email, password);
  }

  /** Return a page heading for assertion. */
  heading(name: string): Locator {
    return this.page.locator('#content').getByRole('heading', { name, exact: true });
  }
}
