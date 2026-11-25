import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { test, expect } from '../../fixtures/pageFixtures';
import { AccountPage } from '../../pages/AccountPage';
import { HomePage } from '../../pages/HomePage';
import { RegisterPage } from '../../pages/RegisterPage';
import { SuccessPage } from '../../pages/SuccessPage';
import { RandomDataUtil } from '../../utils/dataGenerator';

test('Valid customer login @master @sanity @web', async ({ browser, page, accountPage, homePage }) => {
  const applicationUrl = process.env.WEB_APP_URL || 'http://localhost/opencart/upload/';
  let credentials = {
    email: process.env.APP_EMAIL || '',
    password: process.env.APP_PASSWORD || '',
  };

  await homePage.open(applicationUrl);

  if (!credentials.email || credentials.email === 'YOUR_APP_EMAIL' || !credentials.password || credentials.password === 'YOUR_APP_PASSWORD') {
    credentials = {
      email: `login-${randomUUID()}@example.com`,
      password: RandomDataUtil.getPassword(),
    };
    const setupContext = await browser.newContext();
    const setupPage = await setupContext.newPage();
    const setupHomePage = new HomePage(setupPage);
    const setupAccountPage = new AccountPage(setupPage);
    const setupRegisterPage = new RegisterPage(setupPage);
    const setupSuccessPage = new SuccessPage(setupPage);

    await setupHomePage.open(applicationUrl);
    await setupAccountPage.openOption('Register');
    await setupRegisterPage.register({
      firstName: RandomDataUtil.getFirstName(),
      lastName: RandomDataUtil.getLastName(),
      email: credentials.email,
      telephone: RandomDataUtil.getPhoneNumber(),
      password: credentials.password,
    });
    await expect(setupSuccessPage.heading()).toBeVisible();
    await setupContext.close();
  }

  await accountPage.openOption('Login');

  await expect(accountPage.heading('Returning Customer')).toBeVisible();
  await accountPage.login(credentials.email, credentials.password);

  await expect(page).toHaveURL(/route=account\/account/);
  await expect(accountPage.heading('My Account')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Logout', exact: true })).toBeVisible();
});
