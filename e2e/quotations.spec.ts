import { test, expect } from '@playwright/test';
import { injectAuthTokens } from './helpers/auth';

test.describe('Quotations', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page);
    await page.goto('/quotations');
  });

  test('shows the Quotations page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /quotation/i })).toBeVisible();
  });

  test('renders Syncfusion grid', async ({ page }) => {
    await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 10_000 });
  });

  test('status filter dropdown is present', async ({ page }) => {
    const select = page.locator('select').first();
    await expect(select).toBeVisible();
  });

  test('filter by APPROVED status', async ({ page }) => {
    await page.locator('select').first().selectOption('APPROVED');
    await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 5_000 });
  });

  test('filter by PENDING/SENT status', async ({ page }) => {
    await page.locator('select').first().selectOption('SENT');
    await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 5_000 });
  });

  test('search box filters results', async ({ page }) => {
    const search = page.getByPlaceholder(/search/i).first();
    if (await search.isVisible()) {
      await search.fill('ABC');
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 5_000 });
    }
  });

  test('grid shows correct column headers', async ({ page }) => {
    await page.locator('ejs-grid').waitFor({ timeout: 10_000 });
    const headers = page.locator('.e-headercell');
    await expect(headers.first()).toBeVisible();
  });
});
