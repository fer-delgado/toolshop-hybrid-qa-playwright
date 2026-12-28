import { type APIRequestContext, expect } from '@playwright/test';

export interface Product {
  id: string;
  name: string;
  price: number;
}

export interface RegisterUserPayload {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
}

/**
 * Cliente API tipado para operaciones de seeding, verificación y teardown
 * en pruebas híbridas UI + API contra Toolshop.
 */
export class ToolshopApiClient {
  constructor(private readonly request: APIRequestContext) {}

  async getProducts(page = 1): Promise<Product[]> {
    const response = await this.request.get(`/products?page=${page}`);
    expect(response.ok(), `GET /products falló con ${response.status()}`).toBeTruthy();

    const body = (await response.json()) as { data: Product[] };
    return body.data;
  }

  async createCart(): Promise<string> {
    const response = await this.request.post('/carts');
    expect(response.status(), 'POST /carts debe devolver 201').toBe(201);

    const body = (await response.json()) as { id: string };
    return body.id;
  }

  async addItemToCart(cartId: string, productId: string, quantity = 1): Promise<void> {
    const response = await this.request.post(`/carts/${cartId}`, {
      data: {
        product_id: productId,
        quantity,
      },
    });
    expect(response.ok(), `POST /carts/${cartId} falló con ${response.status()}`).toBeTruthy();
  }

  async deleteCart(cartId: string): Promise<void> {
    const response = await this.request.delete(`/carts/${cartId}`);
    // Aceptamos 204 (eliminado) o 404 (si ya no existía) para un teardown idempotente
    expect([204, 404]).toContain(response.status());
  }

  async registerUser(payload: RegisterUserPayload): Promise<void> {
    const response = await this.request.post('/users/register', {
      data: payload,
    });
    expect(
      response.status(),
      `POST /users/register falló con ${response.status()}: ${await response.text()}`
    ).toBe(201);
  }

  async login(email: string, password: string): Promise<string> {
    const response = await this.request.post('/users/login', {
      data: { email, password },
    });
    expect(response.ok(), `POST /users/login falló con ${response.status()}`).toBeTruthy();

    const body = (await response.json()) as { access_token: string };
    return body.access_token;
  }
}
