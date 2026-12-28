import { test, expect } from '@fixtures/test.fixtures';

test.describe('Catálogo y carrito (POM + Custom Fixtures)', () => {
  test('buscar un producto, agregarlo al carrito y verificar en /checkout @smoke', async ({
    catalogPage,
    productPage,
    cartPage,
  }) => {
    const productName = 'Combination Pliers';

    await catalogPage.goto();
    await catalogPage.search(productName);
    await expect(catalogPage.productNames.first()).toContainText(productName);

    await catalogPage.openProductByName(productName);
    await expect(productPage.productName).toHaveText(productName);

    await productPage.addToCart(2);
    await expect(catalogPage.cartQuantityBadge).toHaveText('2');

    await catalogPage.openCart();
    await expect(cartPage.productTitles.first()).toContainText(productName);
    await expect(cartPage.productQuantities.first()).toHaveValue('2');
    await expect(cartPage.cartTotal).toBeVisible();
  });
});
