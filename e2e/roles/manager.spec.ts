import { test, expect } from '@playwright/test';
import { injectAuthTokens } from '../helpers/auth';
import { ROUTE_PERMISSIONS } from '../helpers/route-permissions';

/**
 * MANAGER — superuser with access to ALL routes.
 * Also verifies settings-only features and full sidebar.
 */
test.describe('Role: MANAGER', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page, 'MANAGER');
  });

  // All protected routes must load
  for (const route of ROUTE_PERMISSIONS) {
    test(`can access ${route.label} (${route.path})`, async ({ page }) => {
      await page.goto(route.path);
      await expect(page).not.toHaveURL(/auth\/login/, { timeout: 5_000 });
      await expect(page).not.toHaveURL(/dashboard\?error=access_denied/, { timeout: 5_000 });
      await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
    });
  }

  test('can access Settings — User Management', async ({ page }) => {
    await page.goto('/settings/users');
    await expect(page.getByRole('heading', { name: /user|management/i })).toBeVisible({ timeout: 8_000 });
    // Should see the Create User button
    await expect(page.getByRole('button', { name: /create|add user/i })).toBeVisible({ timeout: 8_000 });
  });

  test('can access Settings — System Settings', async ({ page }) => {
    await page.goto('/settings/system');
    await expect(page.getByRole('heading', { name: /system/i })).toBeVisible({ timeout: 8_000 });
  });

  test('dashboard shows all Quick Action links', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: /new reception/i }).first()).toBeVisible({ timeout: 8_000 });
    await expect(page.getByRole('link', { name: /job kanban/i })).toBeVisible({ timeout: 5_000 });
    await expect(page.getByRole('link', { name: /gate log/i })).toBeVisible({ timeout: 5_000 });
  });
});
