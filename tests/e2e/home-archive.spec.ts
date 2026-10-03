import { test, expect } from '@playwright/test';

test.describe('Homepage v1 archive', () => {
  test('/en/archive/v1 returns 200', async ({ page }) => {
    const res = await page.goto('/en/archive/v1');
    expect(res?.status()).toBe(200);
  });

  test('/en/archive/v1 has noindex meta tag', async ({ page }) => {
    await page.goto('/en/archive/v1');
    const content = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(content).toMatch(/noindex/i);
  });

  test('/robots.txt disallows /archive/', async ({ page }) => {
    const res = await page.goto('/robots.txt');
    expect(res?.status()).toBe(200);
    const body = await res!.text();
    expect(body).toContain('/archive/');
  });
});
