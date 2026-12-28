import { test, expect } from '@fixtures/test.fixtures';

// Se deriva de API_BASE_URL para funcionar igual contra producción o Docker local en CI
const API_HOST = new URL(
  process.env.API_BASE_URL ?? 'https://api.practicesoftwaretesting.com'
).host;

const MOCK_PRODUCT_RESPONSE = {
  current_page: 1,
  data: [
    {
      id: '01MOCKPRODUCT0000000000001',
      name: 'QA Mock Hammer',
      description: 'Producto sintético inyectado vía page.route()',
      price: 99.99,
      is_location_offer: false,
      is_rental: false,
      co2_rating: 'A',
      in_stock: true,
      is_eco_friendly: true,
      product_image: {
        id: '01MOCKIMAGE000000000000001',
        by_name: 'QA Team',
        by_url: 'https://example.com',
        source_name: 'Mock',
        source_url: 'https://example.com',
        file_name: 'hammer01.avif',
        title: 'QA Mock Hammer',
      },
      category: {
        id: '01MOCKCAT00000000000000001',
        name: 'Hammer',
        slug: 'hammer',
      },
      brand: {
        id: '01MOCKBRAND000000000000001',
        name: 'MockTools',
      },
    },
  ],
  from: 1,
  last_page: 1,
  per_page: 9,
  to: 1,
  total: 1,
};

const EMPTY_SEARCH_RESPONSE = {
  current_page: 1,
  data: [],
  from: null,
  last_page: 1,
  per_page: 9,
  to: null,
  total: 0,
};

test.describe('Network Mocking con page.route()', () => {
  test('stubbing de catálogo: renderiza datos sintéticos sin depender del backend @mocking', async ({
    page,
    catalogPage,
  }) => {
    // Usar predicado URL es más preciso que un glob '**/products*'
    await page.route(
      (url) => url.host === API_HOST && url.pathname === '/products',
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_PRODUCT_RESPONSE),
        });
      }
    );

    await catalogPage.goto();

    await expect(catalogPage.productNames).toHaveCount(1);
    await expect(catalogPage.productNames.first()).toHaveText('QA Mock Hammer');
    await expect(page.getByTestId('product-price').first()).toContainText('99.99');
  });

  test('estado vacío: muestra mensaje adecuado cuando la búsqueda no devuelve productos @mocking', async ({
    page,
    catalogPage,
  }) => {
    await page.route(
      (url) => url.host === API_HOST && url.pathname === '/products/search',
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(EMPTY_SEARCH_RESPONSE),
        });
      }
    );

    await catalogPage.goto();
    await catalogPage.search('inexistente');

    await expect(catalogPage.productNames).toHaveCount(0);
    await expect(catalogPage.noResultsMessage).toBeVisible();
  });

  test('resiliencia ante error 500: la UI no queda rota y mantiene controles operativos @mocking', async ({
    page,
    catalogPage,
  }) => {
    await page.route(
      (url) => url.host === API_HOST && url.pathname === '/products/search',
      async (route) => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Internal Server Error (simulado)' }),
        });
      }
    );

    await catalogPage.goto();
    await catalogPage.searchInput.fill('hammer');

    const failedResponse = page.waitForResponse(
      (res) =>
        res.url().includes('/products/search') && res.status() === 500
    );
    await catalogPage.searchSubmitButton.click();
    await failedResponse;

    // Verificamos que la interfaz sigue interactuable (no crash/pantalla blanca)
    await expect(catalogPage.searchInput).toBeVisible();
    await expect(catalogPage.searchSubmitButton).toBeEnabled();
    await expect(catalogPage.productNames).toHaveCount(0);
  });
});
