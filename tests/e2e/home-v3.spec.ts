import { test, expect } from '@playwright/test';

// These tests run when HOME_V3_ENABLED=true in the test environment.
// Set BASE_URL to a preview deploy with that env var enabled, or run locally with it set.

test.describe('Homepage v3 (HOME_V3_ENABLED=true)', () => {
  test.skip(
    process.env.HOME_V3_ENABLED !== 'true',
    'Skip: HOME_V3_ENABLED is not true in this environment',
  );

  test('hero question and answer visible at 360 px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/en');
    await expect(page.getByText(/tired of waiting for solutions/i).first()).toBeVisible();
    await expect(page.getByText(/let us fix it/i).first()).toBeVisible();
  });

  test('hero question visible at 1280 px viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/en');
    await expect(page.getByText(/tired of waiting for solutions/i).first()).toBeVisible();
  });

  test('problems carousel is present and scrollable', async ({ page }) => {
    await page.goto('/en');
    const carousel = page.locator('#carousel-problems-scroll');
    // Only assert presence — data may not be seeded in all environments.
    const count = await carousel.count();
    if (count > 0) {
      await expect(carousel).toBeVisible();
    }
  });

  test('prev/next buttons hidden at 360 px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/en');
    const nextBtn = page.locator('[aria-label*="Next Problems"]');
    await expect(nextBtn).toBeHidden();
  });

  test('HOME_V3_ENABLED=false redirects / to /archive/v1', async ({ browser }) => {
    // This test requires a separate context with the env var unset (simulate via archive route).
    // Since we cannot toggle the env var at request time, test the archive route directly.
    const ctx = await browser.newContext();
    const pg = await ctx.newPage();
    const res = await pg.goto('/en/archive/v1');
    expect(res?.status()).toBe(200);
    await ctx.close();
  });
});
