import { test, expect } from '@playwright/test';

test.describe('Verificación de sesión con storageState', () => {
  test('accede directo a /account sin volver a loguearse @smoke', async ({ page }) => {
    await page.goto('/account');

    await expect(page).toHaveURL(/\/account/);
    await expect(page.getByTestId('page-title')).toHaveText(/my account/i);
    await expect(page.getByTestId('nav-menu')).toBeVisible();
  });

  test('ejemplo sin sesión: sobrescribe storageState para ir a /auth/login', async ({
    browser,
  }) => {
    // Demostración: un contexto limpio no hereda la sesión del proyecto
    const guestContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await guestContext.newPage();

    await page.goto('/account');
    await expect(page).toHaveURL(/\/auth\/login/);

    await guestContext.close();
  });
});
