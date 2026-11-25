import { Locator, Page } from '@playwright/test';

export class LogoutPage {
  constructor(private readonly page: Page) {}

  /** Return the logout confirmation heading. */
  heading(): Locator { return this.page.locator('#content').getByRole('heading', { name: 'Account Logout', exact: true }); }
}
