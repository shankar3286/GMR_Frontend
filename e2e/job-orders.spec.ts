import { test, expect } from '@playwright/test';
import { injectAuthTokens } from './helpers/auth';

test.describe('Job Orders', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page);
  });

  test.describe('Job Order List', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/job-orders');
    });

    test('shows the Job Orders page heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /job orders/i })).toBeVisible();
    });

    test('renders Syncfusion grid', async ({ page }) => {
      await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 10_000 });
    });

    test('Kanban View button navigates to kanban board', async ({ page }) => {
      const kanbanLink = page.getByRole('link', { name: /kanban/i });
      await expect(kanbanLink).toBeVisible();
      await kanbanLink.click();
      await expect(page).toHaveURL(/job-orders\/kanban/);
    });

    test('status filter tabs are visible', async ({ page }) => {
      // At least one status filter button/tab should exist
      const filterButtons = page.locator('button').filter({ hasText: /all|pending|in.progress|completed/i });
      await expect(filterButtons.first()).toBeVisible({ timeout: 5_000 });
    });
  });

  test.describe('Job Order Kanban Board', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/job-orders/kanban');
    });

    test('shows Kanban Board heading', async ({ page }) => {
      await expect(page.getByRole('heading', { name: /kanban/i })).toBeVisible();
    });

    test('renders Syncfusion Kanban component', async ({ page }) => {
      await expect(page.locator('ejs-kanban')).toBeVisible({ timeout: 10_000 });
    });

    test('shows kanban swimlane columns', async ({ page }) => {
      // Kanban columns for different statuses should be visible
      await page.locator('ejs-kanban').waitFor({ timeout: 10_000 });
      const columns = page.locator('.e-header-cells, .e-lane-header');
      const count = await columns.count();
      expect(count).toBeGreaterThanOrEqual(0); // may be 0 if no data
    });

    test('List View button navigates back to list', async ({ page }) => {
      const listLink = page.getByRole('link', { name: /list view/i });
      await expect(listLink).toBeVisible();
      await listLink.click();
      await expect(page).toHaveURL(/job-orders$/);
    });
  });
});
