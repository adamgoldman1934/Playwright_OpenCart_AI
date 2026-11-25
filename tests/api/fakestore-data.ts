import 'dotenv/config';
import { Routes } from '../../api/endpoints/routes';
import { RandomDataUtil } from '../../utils/dataGenerator';

export const baseUrl = (process.env.API_BASE_URL || Routes.BASE_URL).replace(/\/$/, '');
export const url = (route: string): string => `${baseUrl}${route}`;
export const withId = (route: string, id: number): string => url(route.replace('{id}', String(id)));

// Fixed demo payloads make assertions repeatable. The password is generated for each test.
export const product = { title: 'Test product', price: 10, description: 'Test product description', image: 'https://example.com/product.png', category: 'electronics' };
export const updatedProduct = { ...product, title: 'Updated test product', price: 12 };
export const userPayload = () => ({
  email: 'api-test@example.com', username: 'api-test-user', password: RandomDataUtil.getPassword(),
  name: { firstname: 'Api', lastname: 'Tester' },
  address: { city: 'Test City', street: 'Test Street', number: 1, zipcode: '12345', geolocation: { lat: '0', long: '0' } },
  phone: '1234567890',
});
export const cart = { userId: 1, date: '2020-01-01', products: [{ productId: 1, quantity: 1 }] };
export const updatedCart = { ...cart, products: [{ productId: 1, quantity: 2 }] };
