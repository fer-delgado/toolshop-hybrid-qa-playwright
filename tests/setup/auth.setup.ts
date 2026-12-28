import { test as setup } from '@playwright/test';
import path from 'path';
import { LoginPage } from '@pages/LoginPage';

const AUTH_FILE = path.resolve(__dirname, '../../playwright/.auth/customer.json');

setup('autenticar cliente y guardar storageState', async ({ page }) => {
  const email = process.env.TEST_USER_EMAIL;
  const password = process.env.TEST_USER_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'Faltan TEST_USER_EMAIL o TEST_USER_PASSWORD en las variables de entorno (.env).'
    );
  }

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(email, password);
  await loginPage.expectLoggedIn();

  await page.context().storageState({ path: AUTH_FILE });
});
