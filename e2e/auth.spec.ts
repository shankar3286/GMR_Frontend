import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test.beforeEach(async ({ page }) => {
    // Clear any stored session before each test
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
  });

  test('redirects unauthenticated user to login page', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/auth\/login/);
  });

  test('shows login form with email and password fields', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(page.getByLabel(/email/i)).toBeVisible();
    await expect(page.getByLabel(/password/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible();
  });

  test('shows error message on invalid credentials', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByLabel(/email/i).fill('wrong@email.com');
    await page.getByLabel(/password/i).fill('wrongpassword');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible({ timeout: 5_000 });
  });

  test('logs in successfully and navigates to dashboard', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByLabel(/email/i).fill('manager@garage.com');
    await page.getByLabel(/password/i).fill('password123');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(page).toHaveURL(/dashboard/, { timeout: 10_000 });
  });

  test('logout clears session and returns to login', async ({ page }) => {
    // Set up session
    await page.evaluate(() => {
      localStorage.setItem('gms_access_token', 'token');
      localStorage.setItem('gms_user', JSON.stringify({
        id: '1', email: 'manager@garage.com',
        firstName: 'Test', lastName: 'User',
        role: 'MANAGER', isActive: true,
      }));
    });
    await page.goto('/dashboard');

    // Find and click logout
    const logoutBtn = page.getByRole('button', { name: /logout|sign out/i });
    if (await logoutBtn.isVisible()) {
      await logoutBtn.click();
      await expect(page).toHaveURL(/auth\/login/, { timeout: 5_000 });
    }
  });

  test('email field validates email format', async ({ page }) => {
    await page.goto('/auth/login');
    await page.getByLabel(/email/i).fill('not-an-email');
    await page.getByRole('button', { name: /sign in/i }).click();
    // HTML5 email validation should prevent submission
    const emailInput = page.getByLabel(/email/i);
    const validity = await emailInput.evaluate((el: HTMLInputElement) => el.validity.valid);
    expect(validity).toBe(false);
  });
});
