import { type Locator, type Page } from '@playwright/test';

export class CatalogPage {
  readonly page: Page;
  readonly searchInput: Locator;
  readonly searchSubmitButton: Locator;
  readonly searchCompletedBanner: Locator;
  readonly noResultsMessage: Locator;
  readonly productNames: Locator;
  readonly sortSelect: Locator;
  readonly navCartLink: Locator;
  readonly cartQuantityBadge: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmitButton = page.getByTestId('search-submit');
    this.searchCompletedBanner = page.getByTestId('search_completed');
    this.noResultsMessage = page.getByTestId('no-results');
    this.productNames = page.getByTestId('product-name');
    this.sortSelect = page.getByTestId('sort');
    this.navCartLink = page.getByTestId('nav-cart');
    this.cartQuantityBadge = page.getByTestId('cart-quantity');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  async search(term: string): Promise<void> {
    await this.searchInput.fill(term);
    // Esperamos la respuesta real de la API para evitar condiciones de carrera
    const searchResponse = this.page.waitForResponse(
      (res) => res.url().includes('/products/search') && res.status() === 200
    );
    await this.searchSubmitButton.click();
    await searchResponse;
  }

  async openProductByName(name: string): Promise<void> {
    await this.productNames.filter({ hasText: name }).first().click();
  }

  async openCart(): Promise<void> {
    await this.navCartLink.click();
  }
}
