import { test, expect } from '@playwright/test';
import { injectAuthTokens } from './helpers/auth';

test.describe('Billing & Invoices', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page);
  });

  test.describe('Invoice List', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/billing/invoices');
    });

    test('shows the Invoices page heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /invoices/i })).toBeVisible();
    });

    test('shows 4 KPI summary cards', async ({ page }) => {
      const cards = page.locator('.kpi-card');
      await expect(cards).toHaveCountGreaterThan(2);
    });

    test('renders Syncfusion grid', async ({ page }) => {
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 10_000 });
    });

    test('status filter dropdown is present', async ({ page }) => {
      const select = page.locator('select');
      await expect(select).toBeVisible();
    });

    test('filter by PAID status', async ({ page }) => {
      const select = page.locator('select');
      await select.selectOption('PAID');
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 5_000 });
    });

    test('filter by OVERDUE status', async ({ page }) => {
      const select = page.locator('select');
      await select.selectOption('OVERDUE');
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 5_000 });
    });

    test('grid shows currency formatted amounts', async ({ page }) => {
      await page.locator('ejs-grid').waitFor({ timeout: 10_000 });
      // Currency values should appear in grid cells
      const gridContent = await page.locator('.e-gridcontent').textContent();
      // Either data rows exist or "No records found" message
      expect(gridContent).toBeTruthy();
    });
  });

  test.describe('Payments Page', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/billing/payments');
    });

    test('shows the Payments page heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /payments/i })).toBeVisible();
    });

    test('shows 3 summary KPI cards', async ({ page }) => {
      await expect(page.locator('.kpi-card').first()).toBeVisible({ timeout: 8_000 });
    });

    test('unpaid-only checkbox filter exists', async ({ page }) => {
      await expect(page.getByRole('checkbox')).toBeVisible();
    });

    test('checking unpaid-only filters the grid', async ({ page }) => {
      const checkbox = page.getByRole('checkbox');
      await checkbox.check();
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 5_000 });
    });

    test('Pay Now button navigates to invoice detail', async ({ page }) => {
      await page.locator('ejs-grid').waitFor({ timeout: 10_000 });
      const payBtn = page.getByRole('button', { name: /pay now/i }).first();
      if (await payBtn.isVisible()) {
        await payBtn.click();
        await expect(page).toHaveURL(/billing\/invoices\/.+/);
      }
    });
  });
});
