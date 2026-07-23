import { test, expect } from '@playwright/test';
import { injectAuthTokens } from '../helpers/auth';
import { allowedRoutes, blockedRoutes } from '../helpers/route-permissions';

const ROLE = 'GATE_SECURITY' as const;

test.describe('Role: GATE_SECURITY', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page, ROLE);
  });

  for (const route of allowedRoutes(ROLE)) {
    test(`can access ${route.label} (${route.path})`, async ({ page }) => {
      await page.goto(route.path);
      await expect(page).not.toHaveURL(/auth\/login/, { timeout: 5_000 });
      await expect(page).not.toHaveURL(/dashboard\?error=access_denied/, { timeout: 5_000 });
      await expect(page.getByRole('heading').first()).toBeVisible({ timeout: 10_000 });
    });
  }

  for (const route of blockedRoutes(ROLE)) {
    test(`is blocked from ${route.label} (${route.path})`, async ({ page }) => {
      await page.goto(route.path);
      await expect(page).toHaveURL(/dashboard\?error=access_denied|auth\/login/, { timeout: 8_000 });
    });
  }
});
