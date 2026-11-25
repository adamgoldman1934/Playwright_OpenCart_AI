import { test as base, expect } from '@playwright/test';
import { AccountPage } from '../pages/AccountPage';
import { StorePage } from '../pages/StorePage';
import { HomePage } from '../pages/HomePage';
import { RegisterPage } from '../pages/RegisterPage';
import { LoginPage } from '../pages/LoginPage';
import { LogoutPage } from '../pages/LogoutPage';
import { SuccessPage } from '../pages/SuccessPage';
import { SearchPage } from '../pages/SearchPage';
import { ProductPage } from '../pages/ProductPage';
import { CartPage } from '../pages/CartPage';

type PageFixtures = { accountPage: AccountPage; storePage: StorePage; homePage: HomePage; registerPage: RegisterPage; loginPage: LoginPage; logoutPage: LogoutPage; successPage: SuccessPage; searchPage: SearchPage; productPage: ProductPage; cartPage: CartPage };

export const test = base.extend<PageFixtures>({
  accountPage: async ({ page }, use) => { await use(new AccountPage(page)); },
  storePage: async ({ page }, use) => { await use(new StorePage(page)); },
  homePage: async ({ page }, use) => { await use(new HomePage(page)); },
  registerPage: async ({ page }, use) => { await use(new RegisterPage(page)); },
  loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
  logoutPage: async ({ page }, use) => { await use(new LogoutPage(page)); },
  successPage: async ({ page }, use) => { await use(new SuccessPage(page)); },
  searchPage: async ({ page }, use) => { await use(new SearchPage(page)); },
  productPage: async ({ page }, use) => { await use(new ProductPage(page)); },
  cartPage: async ({ page }, use) => { await use(new CartPage(page)); },
});
export { expect };
