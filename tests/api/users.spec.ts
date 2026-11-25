import { test, expect } from '@playwright/test';
import Ajv from 'ajv';
import { Routes } from '../../api/endpoints/routes';
import { DataProvider } from '../../utils/DataReader';
import { url, userPayload, withId } from './fakestore-data';

test.describe('Users API Tests', () => {
  test('GET - All users @master @sanity @api', async ({ request }) => {
    const response = await request.get(url(Routes.GET_ALL_USERS));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBeGreaterThan(0);
  });
  test('GET - User by ID @master @api', async ({ request }) => {
    const response = await request.get(withId(Routes.GET_USER_BY_ID, 1));
    expect(response.status()).toBe(200);
    expect((await response.json()).id).toBe(1);
  });
  test('GET - Users with limit @master @api', async ({ request }) => {
    const response = await request.get(url(Routes.GET_USERS_WITH_LIMIT.replace('{limit}', '3')));
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(3);
  });
  for (const order of ['asc', 'desc'] as const) {
    test(`GET - Users sorted ${order} @master @api`, async ({ request }) => {
      const response = await request.get(url(Routes.GET_USERS_SORTED.replace('{order}', order)));
      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(1);
      const ids: number[] = body.map((item: { id: number }) => item.id);
      expect(ids).toEqual([...ids].sort((a, b) => order === 'asc' ? a - b : b - a));
    });
  }
  test('POST - Create user @master @regression @api', async ({ request }) => {
    const payload = userPayload();
    const response = await request.post(url(Routes.CREATE_USER), { data: payload });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.id).toEqual(expect.any(Number));
    // FakeStore currently returns only the generated id for this endpoint.
    // If a deployment echoes submitted fields, validate those fields as well.
    if (body.username !== undefined) {
      expect(body.username, 'Created user response should echo the submitted username').toBe(payload.username);
      expect(body.email).toBe(payload.email);
      expect(body.name).toEqual(payload.name);
    }
  });
  test('PUT - Update user @master @regression @api', async ({ request }) => {
    const payload = { ...userPayload(), username: 'updated-api-test-user' };
    const response = await request.put(withId(Routes.UPDATE_USER, 1), { data: payload });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.username).toBe(payload.username);
    expect(body.email).toBe(payload.email);
    expect(body.name).toEqual(payload.name);
    expect(body.address).toEqual(payload.address);
  });
  test('DELETE - User @master @regression @api', async ({ request }) => {
    const response = await request.delete(withId(Routes.DELETE_USER, 1));
    expect(response.status()).toBe(200);
    expect((await response.json()).id).toBe(1);
  });
  test('GET - User schema @master @api', async ({ request }) => {
    const response = await request.get(withId(Routes.GET_USER_BY_ID, 1));
    expect(response.status()).toBe(200);
    const validate = new Ajv().compile(DataProvider.readJson('./api/schemas/user_api_schema.json'));
    const valid = validate(await response.json());
    expect(valid, JSON.stringify(validate.errors)).toBe(true);
  });
  test('User CRUD workflow @master @end-to-end @api', async ({ request }) => {
    const payload = userPayload();
    const createdResponse = await request.post(url(Routes.CREATE_USER), { data: payload });
    expect(createdResponse.status()).toBe(201);
    const created = await createdResponse.json();
    expect(created.id).toEqual(expect.any(Number));
    const updatedPayload = { ...payload, username: 'updated-api-test-user' };
    const updated = await request.put(withId(Routes.UPDATE_USER, created.id), { data: updatedPayload });
    expect(updated.status()).toBe(200);
    const body = await updated.json();
    expect(body.username).toBe(updatedPayload.username);
    expect(body.email).toBe(updatedPayload.email);
    expect(body.name).toEqual(updatedPayload.name);
    const deleted = await request.delete(withId(Routes.DELETE_USER, created.id));
    expect(deleted.status()).toBe(200);
  });
});
