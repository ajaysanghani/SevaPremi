import { test, expect } from '@playwright/test';

const LOCALES = ['en', 'hi'];

// Core routes that must load on every deploy
const PUBLIC_ROUTES = [
  { path: '/', name: 'home' },
  { path: '/be-a-sevapremi', name: 'be a sevapremi landing' },
  { path: '/problems', name: 'problems list' },
  { path: '/help', name: 'help centre' },
];

for (const locale of LOCALES) {
  for (const { path, name } of PUBLIC_ROUTES) {
    test(`[${locale}] ${name} loads (200, no error boundary)`, async ({ page }) => {
      const response = await page.goto(`/${locale}${path}`);

      // Page must return 200
      expect(response?.status()).toBe(200);

      // No error boundary rendered. The 500-pattern below is intentionally
      // narrow — bare /500/ false-matches legitimate copy (e.g. the Saathi
      // Fellowship promo says "500-hour fellowship"). We only want to catch
      // Next.js error boundaries / framework error pages.
      await expect(page.getByText(/something went wrong/i)).not.toBeVisible();
      await expect(page.getByText(/500 internal server error/i)).not.toBeVisible();
      await expect(page.getByText(/Application error: a server-side exception/i)).not.toBeVisible();

      // Page must have a meaningful <title>
      const title = await page.title();
      expect(title.length).toBeGreaterThan(5);

      // Take a screenshot for visual review
      await page.screenshot({
        path: `test-results/smoke-${locale}-${name.replace(/\s+/g, '-')}.png`,
        fullPage: false,
      });
    });
  }
}

test('root / serves default locale content (no redirect needed)', async ({ page }) => {
  // localePrefix: 'as-needed' — default locale (en) is served at / without a redirect.
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  const title = await page.title();
  expect(title.length).toBeGreaterThan(5);
});

test('404 page renders for unknown routes', async ({ page }) => {
  const response = await page.goto('/en/this-route-does-not-exist-xyz');
  expect(response?.status()).toBe(404);
});
