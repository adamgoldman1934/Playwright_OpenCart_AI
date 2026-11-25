import { Locator, Page } from '@playwright/test';
import { HomePage } from './HomePage';
import { SearchPage } from './SearchPage';
import { ProductPage } from './ProductPage';
import { CartPage } from './CartPage';

export class StorePage {
  constructor(private readonly page: Page) {}

  /** Open the configured store. */
  async open(url: string): Promise<void> { await new HomePage(this.page).open(url); }

  /** Search using the store header. */
  async search(product: string): Promise<void> {
    await new HomePage(this.page).search(product);
  }

  /** Return the product result link. */
  productResult(product: string): Locator {
    return new SearchPage(this.page).productResult(product);
  }

  /** Return the product details heading. */
  productHeading(product: string): Locator {
    return new ProductPage(this.page).heading(product);
  }

  /** Add the selected quantity to the cart. */
  async addToCart(quantity: string): Promise<void> {
    await new ProductPage(this.page).addToCart(quantity);
  }

  /** Return the product-added confirmation. */
  confirmation(): Locator { return new ProductPage(this.page).confirmation(); }

  /** Open the cart from the confirmation message. */
  async openCart(): Promise<void> {
    await new ProductPage(this.page).openCart();
  }

  /** Return the cart row for the selected product. */
  cartRow(product: string): Locator {
    return new CartPage(this.page).cartRow(product);
  }

  /** Return the cart grand-total row. */
  totalRow(): Locator { return new CartPage(this.page).totalRow(); }
}
