import { Locator, Page } from '@playwright/test';

export class SuccessPage {
  constructor(private readonly page: Page) {}

  /** Return the account creation confirmation heading. */
  heading(): Locator { return this.page.locator('#content').getByRole('heading', { name: 'Your Account Has Been Created!', exact: true }); }
}
