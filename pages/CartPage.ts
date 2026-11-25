import { Locator, Page } from '@playwright/test';

export class CartPage {
  constructor(private readonly page: Page) {}

  /** Return the cart row for a product. */
  cartRow(product: string): Locator {
    return this.page.getByRole('row').filter({ has: this.page.getByRole('link', { name: product, exact: true }) });
  }

  /** Return the cart grand-total row. */
  totalRow(): Locator { return this.page.getByRole('row').filter({ has: this.page.getByRole('cell', { name: 'Total:', exact: true }) }); }
}
