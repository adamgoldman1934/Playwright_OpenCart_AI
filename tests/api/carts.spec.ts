import { test, expect } from '@playwright/test';
import Ajv from 'ajv';
import { Routes } from '../../api/endpoints/routes';
import { DataProvider } from '../../utils/DataReader';
import { cart, updatedCart, url, withId } from './fakestore-data';

test.describe('Carts API Tests', () => {
  test('GET - All carts @master @sanity @api', async ({ request }) => {
    const response = await request.get(url(Routes.GET_ALL_CARTS));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
  });
  test('GET - Cart by ID @master @api', async ({ request }) => {
    const response = await request.get(withId(Routes.GET_CART_BY_ID, 1));
    expect(response.status()).toBe(200);
    expect((await response.json()).id).toBe(1);
  });
  test('GET - Carts by date range @master @api', async ({ request }) => {
    const start = '2020-01-01';
    const end = '2020-12-31';
    const route = Routes.GET_CARTS_BY_DATE_RANGE.replace('{startdate}', start).replace('{enddate}', end);
    const response = await request.get(url(route));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    for (const item of body) {
      expect(item.date.slice(0, 10) >= start).toBe(true);
      expect(item.date.slice(0, 10) <= end).toBe(true);
    }
  });
  test('GET - User carts @master @api', async ({ request }) => {
    const response = await request.get(url(Routes.GET_USER_CART.replace('{userId}', '1')));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
    for (const item of body) expect(item.userId).toBe(1);
  });
  test('GET - Carts with limit @master @api', async ({ request }) => {
    const response = await request.get(url(Routes.GET_CARTS_WITH_LIMIT.replace('{limit}', '3')));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(3);
  });
  for (const order of ['asc', 'desc'] as const) {
    test(`GET - Carts sorted ${order} @master @api`, async ({ request }) => {
      const response = await request.get(url(Routes.GET_CARTS_SORTED.replace('{order}', order)));
      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(1);
      const ids: number[] = body.map((item: { id: number }) => item.id);
      expect(ids).toEqual([...ids].sort((a, b) => order === 'asc' ? a - b : b - a));
    });
  }
  test('POST - Create cart @master @regression @api', async ({ request }) => {
    const response = await request.post(url(Routes.CREATE_CART), { data: cart });
    expect(response.status()).toBe(201);
    expect(await response.json()).toEqual(expect.objectContaining({ id: expect.any(Number), ...cart }));
  });
  test('PUT - Update cart @master @regression @api', async ({ request }) => {
    const response = await request.put(withId(Routes.UPDATE_CART, 1), { data: updatedCart });
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(expect.objectContaining({ id: 1, ...updatedCart }));
  });
  test('DELETE - Cart @master @regression @api', async ({ request }) => {
    const response = await request.delete(withId(Routes.DELETE_CART, 1));
    expect(response.status()).toBe(200);
    expect((await response.json()).id).toBe(1);
  });
  test('GET - Cart schema @master @api', async ({ request }) => {
    const response = await request.get(withId(Routes.GET_CART_BY_ID, 1));
    expect(response.status()).toBe(200);
    const validate = new Ajv().compile(DataProvider.readJson('./api/schemas/cart_api_schema.json'));
    const valid = validate(await response.json());
    expect(valid, JSON.stringify(validate.errors)).toBe(true);
  });
  test('Cart CRUD workflow @master @end-to-end @api', async ({ request }) => {
    const createdResponse = await request.post(url(Routes.CREATE_CART), { data: cart });
    expect(createdResponse.status()).toBe(201);
    const created = await createdResponse.json();
    expect(created).toEqual(expect.objectContaining({ id: expect.any(Number), ...cart }));
    const updated = await request.put(withId(Routes.UPDATE_CART, created.id), { data: updatedCart });
    expect(updated.status()).toBe(200);
    expect(await updated.json()).toEqual(expect.objectContaining({ id: created.id, ...updatedCart }));
    const deleted = await request.delete(withId(Routes.DELETE_CART, created.id));
    expect(deleted.status()).toBe(200);
  });
});
