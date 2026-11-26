import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { test, expect } from '../../fixtures/pageFixtures';
import { RandomDataUtil } from '../../utils/dataGenerator';

test('Valid customer login @master @sanity @web', async ({ page, accountPage, homePage, registerPage, loginPage, logoutPage, successPage }) => {
  const applicationUrl = process.env.WEB_APP_URL || 'http://localhost/opencart/upload/';
  const customer = {
    firstName: RandomDataUtil.getFirstName(),
    lastName: RandomDataUtil.getLastName(),
    email: `login-${randomUUID()}@example.com`,
    telephone: RandomDataUtil.getPhoneNumber(),
    password: RandomDataUtil.getPassword(),
  };

  await test.step('1) Open the application', async () => {
    await homePage.open(applicationUrl);
  });

  await test.step('2) Register a temporary customer', async () => {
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

  await test.step('5) Navigate to Login', async () => {
    await homePage.openAccountOption('Login');
    await expect(accountPage.heading('Returning Customer')).toBeVisible();
  });

  await test.step('6) Log in with the registered credentials', async () => {
    await loginPage.login(customer.email, customer.password);
  });

  await test.step('7) Verify successful authentication', async () => {
    await expect(accountPage.heading('My Account')).toBeVisible();
  });

  await test.step('8) Verify authenticated account navigation', async () => {
    await expect(page.getByRole('link', { name: 'Logout', exact: true })).toBeVisible();
  });
});
