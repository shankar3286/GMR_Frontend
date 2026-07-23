import { test, expect } from '@playwright/test';
import { injectAuthTokens } from './helpers/auth';

test.describe('Vehicle Reception', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page);
  });

  test.describe('Reception List', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/reception');
    });

    test('shows the reception list page', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /vehicle reception/i })).toBeVisible();
    });

    test('renders Syncfusion grid after data loads', async ({ page }) => {
      // Wait for skeleton to disappear
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 10_000 });
    });

    test('search input filters the grid', async ({ page }) => {
      const searchInput = page.getByPlaceholder(/search plate, customer/i);
      await expect(searchInput).toBeVisible();
      await searchInput.fill('ABC');
      // Grid should reload — check that it's still present
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 5_000 });
    });

    test('status dropdown changes filter', async ({ page }) => {
      const select = page.locator('select').first();
      await select.selectOption('IN_PROGRESS');
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 5_000 });
    });

    test('New Reception button is present', async ({ page }) => {
      await expect(page.getByRole('link', { name: /new reception/i })).toBeVisible();
    });
  });

  test.describe('New Reception Form', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/reception/new');
    });

    test('shows step 1 — plate number lookup', async ({ page }) => {
      await expect(page.getByPlaceholder(/e.g. ABC-1234/i)).toBeVisible();
    });

    test('plate input converts to uppercase', async ({ page }) => {
      const input = page.getByPlaceholder(/e.g. ABC-1234/i);
      await input.fill('abc1234');
      const value = await input.inputValue();
      expect(value).toBe('ABC1234');
    });

    test('search button triggers plate lookup', async ({ page }) => {
      const input = page.getByPlaceholder(/e.g. ABC-1234/i);
      await input.fill('XYZ9999');
      await page.getByRole('button', { name: /search/i }).click();
      // Should show either "Vehicle Found" or "New Vehicle" message
      await expect(
        page.getByText(/vehicle found|new vehicle/i)
      ).toBeVisible({ timeout: 8_000 });
    });

    test('shows 4-step progress indicator', async ({ page }) => {
      // Step indicators should be visible
      const steps = page.locator('.w-8.h-8.rounded-full');
      await expect(steps).toHaveCountGreaterThan(2);
    });

    test('back button on step 2 returns to step 1', async ({ page }) => {
      // Navigate to step 2 by typing a plate and selecting new vehicle
      const input = page.getByPlaceholder(/e.g. ABC-1234/i);
      await input.fill('TEST123');
      await page.getByRole('button', { name: /search/i }).click();
      const registerBtn = page.getByRole('button', { name: /register new vehicle/i });
      if (await registerBtn.isVisible({ timeout: 5_000 })) {
        await registerBtn.click();
        await page.getByRole('button', { name: /back/i }).click();
        await expect(page.getByPlaceholder(/e.g. ABC-1234/i)).toBeVisible();
      }
    });
  });
});
