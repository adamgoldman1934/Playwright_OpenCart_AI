import { test, expect } from '@playwright/test';
import Ajv from 'ajv';
import { Routes } from '../../api/endpoints/routes';
import { DataProvider } from '../../utils/DataReader';
import { product, updatedProduct, url, withId } from './fakestore-data';

test.describe('Products API Tests', () => {
  test('GET - All products @master @sanity @api', async ({ request }) => {
    const response = await request.get(url(Routes.GET_ALL_PRODUCTS));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    for (const item of body) {
      expect(item.id).toEqual(expect.any(Number));
      expect(item.title).toEqual(expect.any(String));
      expect(item.price).toEqual(expect.any(Number));
      expect(item.category).toEqual(expect.any(String));
      expect(item.image).toEqual(expect.any(String));
    }
  });
  test('GET - Product by ID @master @api', async ({ request }) => {
    const response = await request.get(withId(Routes.GET_PRODUCT_BY_ID, 1));
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(expect.objectContaining({ id: 1, title: expect.any(String), price: expect.any(Number), category: expect.any(String), image: expect.any(String) }));
  });
  test('GET - Products with limit @master @api', async ({ request }) => {
    const response = await request.get(url(Routes.GET_PRODUCTS_WITH_LIMIT.replace('{limit}', '3')));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(3);
  });
  for (const order of ['asc', 'desc'] as const) {
    test(`GET - Products sorted ${order} @master @api`, async ({ request }) => {
      const response = await request.get(url(Routes.GET_PRODUCTS_SORTED.replace('{order}', order)));
      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(1);
      const ids: number[] = body.map((item: { id: number }) => item.id);
      expect(ids).toEqual([...ids].sort((a, b) => order === 'asc' ? a - b : b - a));
    });
  }
  test('GET - All categories @master @api', async ({ request }) => {
    const response = await request.get(url(Routes.GET_ALL_CATEGORIES));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    expect(body.every((category: unknown) => typeof category === 'string')).toBe(true);
  });
  test('GET - Products by category @master @api', async ({ request }) => {
    const category = 'electronics';
    const response = await request.get(url(Routes.GET_PRODUCTS_BY_CATEGORY.replace('{category}', encodeURIComponent(category))));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    for (const item of body) expect(item.category).toBe(category);
  });
  test('POST - Create product @master @regression @api', async ({ request }) => {
    const response = await request.post(url(Routes.CREATE_PRODUCT), { data: product });
    expect(response.status()).toBe(201);
    expect(await response.json()).toEqual(expect.objectContaining({ id: expect.any(Number), ...product }));
  });
  test('PUT - Update product @master @regression @api', async ({ request }) => {
    const response = await request.put(withId(Routes.UPDATE_PRODUCT, 1), { data: updatedProduct });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(expect.objectContaining({ id: 1, ...updatedProduct }));
  });
  test('DELETE - Product @master @regression @api', async ({ request }) => {
    const response = await request.delete(withId(Routes.DELETE_PRODUCT, 1));
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(expect.objectContaining({ id: 1 }));
  });
  test('GET - Product schema @master @api', async ({ request }) => {
    const response = await request.get(withId(Routes.GET_PRODUCT_BY_ID, 1));
    expect(response.status()).toBe(200);
    const validate = new Ajv().compile(DataProvider.readJson('./api/schemas/product_api_schema.json'));
    const valid = validate(await response.json());
    expect(valid, JSON.stringify(validate.errors)).toBe(true);
  });
  test('Product CRUD workflow @master @end-to-end @api', async ({ request }) => {
    const createdResponse = await request.post(url(Routes.CREATE_PRODUCT), { data: product });
    expect(createdResponse.status()).toBe(201);
    const created = await createdResponse.json();
    expect(created.id).toEqual(expect.any(Number));
    const updated = await request.put(withId(Routes.UPDATE_PRODUCT, created.id), { data: updatedProduct });
    expect(updated.status()).toBe(200);
    expect(await updated.json()).toEqual(expect.objectContaining({ id: created.id, ...updatedProduct }));
    const deleted = await request.delete(withId(Routes.DELETE_PRODUCT, created.id));
    expect(deleted.status()).toBe(200);
  });
});
