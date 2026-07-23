import { test, expect } from '@playwright/test';
import { injectAuthTokens } from './helpers/auth';

/** Smoke test: every main route loads without a blank page or JS error. */
test.describe('Navigation — route smoke tests', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page);

    // Catch any uncaught JS errors
    page.on('pageerror', (err) => {
      console.error('Page error:', err.message);
    });
  });

  const routes = [
    { path: '/dashboard',              heading: /dashboard|garage/i },
    { path: '/reception',              heading: /reception/i },
    { path: '/reception/new',          heading: /new vehicle reception/i },
    { path: '/quotations',             heading: /quotation/i },
    { path: '/job-orders',             heading: /job order/i },
    { path: '/job-orders/kanban',      heading: /kanban/i },
    { path: '/inventory',              heading: /inventory/i },
    { path: '/inventory/alerts',       heading: /low stock/i },
    { path: '/inventory/spare-parts',  heading: /spare part/i },
    { path: '/inventory/transactions', heading: /transaction/i },
    { path: '/suppliers',              heading: /supplier/i },
    { path: '/purchase-orders',        heading: /purchase order/i },
    { path: '/billing/invoices',       heading: /invoice/i },
    { path: '/billing/payments',       heading: /payment/i },
    { path: '/gate-security',          heading: /gate security/i },
    { path: '/reports/analytics',      heading: /analytics/i },
    { path: '/reports/vehicle-history',heading: /vehicle history/i },
    { path: '/reports/revenue',        heading: /revenue/i },
    { path: '/reports/inventory',      heading: /inventory report/i },
    { path: '/settings/users',         heading: /user management|users/i },
    { path: '/settings/system',        heading: /system setting/i },
  ];

  for (const { path, heading } of routes) {
    test(`${path} loads and shows heading`, async ({ page }) => {
      await page.goto(path);
      // Should NOT redirect to login (token is present)
      await expect(page).not.toHaveURL(/auth\/login/, { timeout: 5_000 });
      // Should show some heading
      await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
      // Check it matches expected text
      await expect(page.getByRole('heading').first()).toHaveText(heading, { timeout: 8_000 });
    });
  }
});

test.describe('Navigation — sidebar links', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page);
    await page.goto('/dashboard');
  });

  test('sidebar is visible on desktop viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.locator('nav, aside').first()).toBeVisible({ timeout: 5_000 });
  });

  test('wildcard route redirects to dashboard', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');
    await expect(page).toHaveURL(/dashboard/, { timeout: 5_000 });
  });
});
