import { test, expect } from '@playwright/test';
import { injectAuthTokens } from './helpers/auth';

test.describe('Inventory', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page);
  });

  test.describe('Inventory List', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/inventory');
    });

    test('shows the Inventory page heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /inventory/i })).toBeVisible();
    });

    test('renders Syncfusion grid', async ({ page }) => {
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 10_000 });
    });

    test('Add Item button is visible', async ({ page }) => {
      await expect(page.getByRole('button', { name: /add item/i })).toBeVisible();
    });

    test('search input is present', async ({ page }) => {
      const search = page.getByPlaceholder(/search/i).first();
      await expect(search).toBeVisible();
    });

    test('Add Item dialog opens on button click', async ({ page }) => {
      await page.getByRole('button', { name: /add item/i }).click();
      // Dialog should appear
      await expect(
        page.locator('ejs-dialog, [role="dialog"]').first()
      ).toBeVisible({ timeout: 3_000 });
    });
  });

  test.describe('Low Stock Alerts', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/inventory/alerts');
    });

    test('shows Low Stock Alerts heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /low stock/i })).toBeVisible();
    });

    test('renders grid or empty state', async ({ page }) => {
      const grid = page.locator('ejs-grid');
      const emptyMsg = page.getByText(/all stock levels are healthy/i);
      await expect(grid.or(emptyMsg)).toBeVisible({ timeout: 10_000 });
    });
  });

  test.describe('Spare Part Requests', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/inventory/spare-parts');
    });

    test('shows Spare Part Requests heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /spare part/i })).toBeVisible();
    });

    test('renders grid', async ({ page }) => {
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 10_000 });
    });
  });

  test.describe('Inventory Transactions', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/inventory/transactions');
    });

    test('shows Transactions heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /transaction/i })).toBeVisible();
    });

    test('shows master list of inventory items', async ({ page }) => {
      // Left panel item list should be visible
      await expect(page.locator('.card').first()).toBeVisible({ timeout: 8_000 });
    });
  });
});
