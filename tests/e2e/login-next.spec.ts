import { test, expect } from '@playwright/test';

test.describe('Login ?next= redirect', () => {
  test('login page renders with next param in URL', async ({ page }) => {
    await page.goto('/en/login?next=/en/problems/foo');
    const res = await page.waitForResponse((r) => r.url().includes('/en/login'));
    expect(res.status()).toBe(200);
  });

  test('next=https://evil.com/foo — sign-in form renders (safe fallback check)', async ({
    page,
  }) => {
    // Verify the login page loads without crashing on a malicious next value.
    const res = await page.goto('/en/login?next=https://evil.com/foo');
    expect(res?.status()).toBe(200);
    // The form should still be on /en/login — not redirected externally.
    expect(page.url()).toContain('/login');
  });

  test('next=javascript:alert(1) — login page loads safely', async ({ page }) => {
    const res = await page.goto('/en/login?next=javascript:alert(1)');
    expect(res?.status()).toBe(200);
    expect(page.url()).toContain('/login');
  });
});
