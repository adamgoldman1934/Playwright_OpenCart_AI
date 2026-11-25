import { Locator, Page } from '@playwright/test';

export class SearchPage {
  constructor(private readonly page: Page) {}

  /** Return a matching product result link. */
  productResult(product: string): Locator {
    return this.page.getByRole('heading', { name: product, exact: true }).getByRole('link');
  }
}
