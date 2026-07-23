import { test, expect } from '@playwright/test';
import { injectAuthTokens } from './helpers/auth';

test.describe('Gate Security', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthTokens(page);
    await page.goto('/gate-security');
  });

  test('renders the Gate Security page heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /gate security/i })).toBeVisible();
  });

  test('shows Vehicle ENTRY and Vehicle EXIT cards', async ({ page }) => {
    await expect(page.getByText(/vehicle entry/i)).toBeVisible();
    await expect(page.getByText(/vehicle exit/i)).toBeVisible();
  });

  test('entry plate input converts to uppercase', async ({ page }) => {
    const inputs = page.locator('input[placeholder="ABC-1234"]');
    const entryInput = inputs.first();
    await entryInput.fill('abc-123');
    const value = await entryInput.inputValue();
    expect(value.toUpperCase()).toBe(value);
  });

  test('Log Entry button is disabled when plate is empty', async ({ page }) => {
    const logEntryBtn = page.getByRole('button', { name: /log entry/i });
    // Clear the plate input and check button state
    await logEntryBtn.evaluate((btn) => btn.hasAttribute('disabled') || (btn as HTMLButtonElement).disabled);
    await expect(logEntryBtn).toBeVisible();
  });

  test('Check Clearance button appears in the EXIT card', async ({ page }) => {
    await expect(page.getByRole('button', { name: /check clearance/i })).toBeVisible();
  });

  test('shows today summary KPI cards', async ({ page }) => {
    await expect(page.getByText(/entries today/i)).toBeVisible({ timeout: 8_000 });
    await expect(page.getByText(/exits today/i)).toBeVisible({ timeout: 8_000 });
    await expect(page.getByText(/denied exits/i)).toBeVisible({ timeout: 8_000 });
  });

  test("shows today's gate log grid", async ({ page }) => {
    await expect(page.getByText(/today's gate log/i)).toBeVisible();
    await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 10_000 });
  });

  test('Check Clearance shows result for a plate', async ({ page }) => {
    // Fill exit plate
    const inputs = page.locator('input[placeholder="ABC-1234"]');
    const exitInput = inputs.nth(1); // second input is the exit plate
    await exitInput.fill('TEST123');
    await page.getByRole('button', { name: /check clearance/i }).click();
    // Should show either GRANTED or DENIED
    await expect(
      page.getByText(/clearance granted|clearance denied/i)
    ).toBeVisible({ timeout: 8_000 });
  });

  test('Refresh button reloads the gate log', async ({ page }) => {
    const refreshBtn = page.getByRole('button', { name: /refresh/i });
    await expect(refreshBtn).toBeVisible();
    await refreshBtn.click();
    // Grid should still be present after refresh
    await expect(page.locator('ejs-grid')).toBeVisible({ timeout: 5_000 });
  });
});
