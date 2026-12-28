import { test, expect } from '@fixtures/test.fixtures';

test.describe('Pruebas híbridas UI + API', () => {
  test('seeding de carrito vía API, validación de paridad de precios en UI y teardown @smoke', async ({
    page,
    apiClient,
    cartPage,
    catalogPage,
  }) => {
    // 1. Precondición por API (sin tocar la UI del catálogo ni de producto)
    const products = await apiClient.getProducts(1);
    const targetProduct = products[0];
    const quantity = 3;
    const expectedTotal = (targetProduct.price * quantity).toFixed(2);

    const cartId = await apiClient.createCart();
    try {
      await apiClient.addItemToCart(cartId, targetProduct.id, quantity);

      // 2. Inyectar estado del carrito en sessionStorage antes de abrir la página
      await page.addInitScript(
        ({ id, qty }) => {
          window.sessionStorage.setItem('cart_id', id);
          window.sessionStorage.setItem('cart_quantity', qty);
        },
        { id: cartId, qty: String(quantity) }
      );

      // 3. Validar directo en /checkout usando los datos reales de la API como fuente de verdad
      await cartPage.goto();

      await expect(catalogPage.cartQuantityBadge).toHaveText(String(quantity));
      await expect(cartPage.productTitles.first()).toContainText(targetProduct.name);
      await expect(cartPage.productQuantities.first()).toHaveValue(String(quantity));
      await expect(cartPage.cartTotal).toContainText(expectedTotal);
    } finally {
      // 4. Teardown garantizado incluso si falla una aserción
      await apiClient.deleteCart(cartId);
    }
  });

  test('usuario creado vía API inicia sesión inyectando JWT en localStorage', async ({
    browser,
    apiClient,
  }) => {
    const uniqueId = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const user = {
      first_name: 'Qa',
      last_name: 'Hybrid',
      email: `qa.hybrid.${uniqueId}@example.com`,
      password: 'StrongPassword!123',
    };

    // 1. Crear usuario aislado y obtener JWT por API (inmune a cuentas demo compartidas)
    await apiClient.registerUser(user);
    const token = await apiClient.login(user.email, user.password);

    // 2. Abrir contexto limpio (sin el storageState global) e inyectar el JWT antes de navegar
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();

    try {
      await page.addInitScript((jwt) => {
        window.localStorage.setItem('auth-token', jwt);
      }, token);

      // 3. Verificar en UI que el usuario ya está autenticado sin pasar por /auth/login
      await page.goto('/account');

      await expect(page).toHaveURL(/\/account/);
      await expect(page.getByTestId('nav-menu')).toContainText(
        `${user.first_name} ${user.last_name}`
      );
    } finally {
      await context.close();
    }
  });
});
