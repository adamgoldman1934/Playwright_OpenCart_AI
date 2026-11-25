import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { test, expect } from '../../fixtures/pageFixtures';
import { RandomDataUtil } from '../../utils/dataGenerator';
import { Helper } from '../../utils/helper';

test('Complete customer shopping journey @master @regression @end-to-end @web', async ({ accountPage, homePage, registerPage, loginPage, logoutPage, successPage, searchPage, productPage, cartPage }) => {
  test.setTimeout(90_000);
  const customer = {
    firstName: RandomDataUtil.getFirstName(),
    lastName: RandomDataUtil.getLastName(),
    email: `shop-${randomUUID()}@example.com`,
    telephone: '1234567890',
    password: RandomDataUtil.getPassword(),
  };
  const { productName, productQuantity, totalPrice } = Helper.getProductDetails();

  await test.step('1) Open the application', async () => {
    await homePage.open(process.env.WEB_APP_URL || 'http://localhost/opencart/upload/');
  });

  await test.step('2) Register a new customer', async () => {
    await homePage.openAccountOption('Register');
    await expect(registerPage.heading()).toBeVisible();
    await registerPage.register(customer);
  });

  await test.step('3) Verify successful registration', async () => {
    await expect(successPage.heading()).toBeVisible();
  });

  await test.step('4) Log out', async () => {
    await homePage.openAccountOption('Logout');
    await expect(logoutPage.heading()).toBeVisible();
  });

  await test.step('5) Log in with the new credentials', async () => {
    await homePage.openAccountOption('Login');
    await loginPage.login(customer.email, customer.password);
  });

  await test.step('6) Verify successful authentication', async () => {
    await expect(accountPage.heading('My Account')).toBeVisible();
  });

  await test.step('7) Search for the product', async () => {
    await homePage.search(productName);
    await expect(searchPage.productResult(productName)).toBeVisible();
  });

  await test.step('8) Open the product details page', async () => {
    await searchPage.productResult(productName).click();
    await expect(productPage.heading(productName)).toBeVisible();
  });

  await test.step('9) Add the product to the cart', async () => {
    await productPage.addToCart(productQuantity);
    await expect(productPage.confirmation()).toContainText(productName);
  });

  await test.step('10) Open the shopping cart', async () => {
    await productPage.openCart();
  });

  await test.step('11) Verify the correct product', async () => {
    await expect(cartPage.cartRow(productName)).toHaveCount(1);
  });

  await test.step('12) Verify the quantity', async () => {
    await expect(cartPage.cartRow(productName).getByRole('textbox')).toHaveValue(productQuantity);
  });

  await test.step('13) Verify the product price', async () => {
    await expect(cartPage.cartRow(productName).getByRole('cell', { name: totalPrice, exact: true })).toHaveCount(2);
  });

  await test.step('14) Verify the applicable cart total', async () => {
    await expect(cartPage.totalRow().getByRole('cell', { name: totalPrice, exact: true })).toBeVisible();
  });

  await test.step('15) Complete the journey', async () => {
    console.log('Shopping journey completed successfully.');
  });
});
