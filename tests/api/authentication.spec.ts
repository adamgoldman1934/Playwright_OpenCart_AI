import { test, expect } from '@playwright/test';
import { Routes } from '../../api/endpoints/routes';
import { url, withId } from './fakestore-data';

test.describe('Authentication API Tests', () => {
  test('POST - Successful login @master @sanity @api', async ({ request }) => {
    // FakeStore publishes demo user credentials through its users endpoint.
    const userResponse = await request.get(withId(Routes.GET_USER_BY_ID, 1));
    expect(userResponse.status(), 'Demo user must be available').toBe(200);
    const user = await userResponse.json();
    const response = await request.post(url(Routes.AUTH_LOGIN), { data: { username: user.username, password: user.password } });
    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(0);
  });

  test('POST - Invalid login @master @regression @api', async ({ request }) => {
    const response = await request.post(url(Routes.AUTH_LOGIN), { data: { username: 'invalid-test-user', password: 'invalid-test-password' } });
    expect(response.status()).toBe(401);
    expect((await response.text()).trim()).toBe('username or password is incorrect');
  });
});
