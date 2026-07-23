import { Page } from '@playwright/test';

export type AppRole =
  | 'MANAGER'
  | 'RECEPTIONIST'
  | 'TECHNICIAN'
  | 'STOREKEEPER'
  | 'ACCOUNTANT'
  | 'GATE_SECURITY';

export const TEST_USER = {
  email: 'manager@garage.com',
  password: 'password123',
};

/** Log in via the UI and wait for the dashboard to be visible. */
export async function loginAs(page: Page, email = TEST_USER.email, password = TEST_USER.password) {
  await page.goto('/auth/login');
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL('**/dashboard', { timeout: 10_000 });
}

/**
 * Inject tokens directly into localStorage for the given role.
 * Much faster than UI login — use this for non-auth tests.
 */
export async function injectAuthTokens(page: Page, role: AppRole = 'MANAGER') {
  const mockUser = {
    id: `test-${role.toLowerCase()}-id`,
    email: `${role.toLowerCase()}@garage.com`,
    firstName: role.charAt(0) + role.slice(1).toLowerCase(),
    lastName: 'User',
    role,
    isActive: true,
  };
  await page.goto('/');
  await page.evaluate((user) => {
    localStorage.setItem('gms_access_token', 'mock-access-token');
    localStorage.setItem('gms_refresh_token', 'mock-refresh-token');
    localStorage.setItem('gms_user', JSON.stringify(user));
  }, mockUser);
}
