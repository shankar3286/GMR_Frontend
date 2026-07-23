import { test, expect } from '@playwright/test';
import { injectAuthTokens } from './helpers/auth';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page);
    await page.goto('/dashboard');
  });

  test('renders the dashboard page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 5_000 });
  });

  test('shows KPI cards after data loads', async ({ page }) => {
    // Wait for skeleton to disappear — KPI cards should appear
    await expect(page.locator('.kpi-card').first()).toBeVisible({ timeout: 10_000 });
    const kpiCards = page.locator('.kpi-card');
    await expect(kpiCards).toHaveCountGreaterThan(3);
  });

  test('New Reception button navigates to the reception form', async ({ page }) => {
    await page.getByRole('link', { name: /new reception/i }).first().click();
    await expect(page).toHaveURL(/reception\/new/);
  });

  test('Quick Action — Job Kanban link works', async ({ page }) => {
    await page.getByRole('link', { name: /job kanban/i }).click();
    await expect(page).toHaveURL(/job-orders\/kanban/);
  });

  test('Quick Action — Gate Log link works', async ({ page }) => {
    await page.getByRole('link', { name: /gate log/i }).click();
    await expect(page).toHaveURL(/gate-security/);
  });

  test('Quick Action — Low Stock link works', async ({ page }) => {
    await page.getByRole('link', { name: /low stock/i }).click();
    await expect(page).toHaveURL(/inventory\/alerts/);
  });

  test('renders vehicle status pipeline chart', async ({ page }) => {
    await expect(page.locator('ejs-accumulationchart').first()).toBeVisible({ timeout: 10_000 });
  });
});
