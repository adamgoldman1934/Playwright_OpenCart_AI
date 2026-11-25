import { Locator, Page } from '@playwright/test';

export class ProductPage {
  constructor(private readonly page: Page) {}

  /** Return the product details heading. */
  heading(product: string): Locator { return this.page.getByRole('heading', { name: product, exact: true, level: 1 }); }

  /** Add the selected quantity to the cart. */
  async addToCart(quantity: string): Promise<void> {
    await this.page.getByLabel('Qty').fill(quantity);
    await this.page.getByRole('button', { name: 'Add to Cart' }).click();
  }

  /** Return the product-added confirmation. */
  confirmation(): Locator { return this.page.getByText('Success: You have added'); }

  /** Open the cart from the confirmation. */
  async openCart(): Promise<void> { await this.confirmation().getByRole('link', { name: 'shopping cart' }).click(); }
}
