import { test, expect } from '@playwright/test';

// Requires at least one seeded stakeholder and solution slug.
// Falls back to skipping assertions gracefully when seeds are absent.
//
// Problem detail pages no longer use the login nudge — they own a single
// StickyActionBar instead (P3.7 Slice 2; see problem-detail.spec.ts).

const STAKEHOLDER_PATH = '/solvers';
const SOLUTION_PATH = '/solutions';

// localePrefix is 'as-needed' — default-locale links render without /en.
async function getFirstCardHref(page: import('@playwright/test').Page, listPath: string) {
  await page.goto(listPath);
  await page
    .locator(`a[href*="${listPath}/"]:not([href$="/new"])`)
    .first()
    .waitFor({ timeout: 15_000 })
    .catch(() => {});
  const hrefs = await page.$$eval(`a[href*="${listPath}/"]`, (els) =>
    els.map((e) => e.getAttribute('href')),
  );
  return hrefs.find((h): h is string => !!h && !/\/new$/.test(h)) ?? null;
}

test.describe('Detail page login nudge — anonymous visitor', () => {
  test('Nudge shows on stakeholder detail page', async ({ page }) => {
    const href = await getFirstCardHref(page, STAKEHOLDER_PATH);
    if (!href) test.skip();

    await page.goto(href!);
    const nudge = page.locator('[role="region"][aria-label]').filter({ hasText: /sign in/i });
    await expect(nudge).toBeVisible({ timeout: 5000 });
  });

  test('Sign-in link on nudge goes to /login?next=<current-path>', async ({ page }) => {
    const href = await getFirstCardHref(page, STAKEHOLDER_PATH);
    if (!href) test.skip();

    await page.goto(href!);
    const signInLink = page
      .locator('[role="region"] a')
      .filter({ hasText: /sign in/i })
      .first();
    await expect(signInLink).toBeVisible({ timeout: 5000 });

    const loginHref = await signInLink.getAttribute('href');
    expect(loginHref).toMatch(/\/login\?next=/);
    expect(loginHref).toContain(encodeURIComponent(href!));
  });

  test('Dismiss removes nudge without page reload', async ({ page }) => {
    const href = await getFirstCardHref(page, STAKEHOLDER_PATH);
    if (!href) test.skip();

    await page.goto(href!);
    const nudge = page.locator('[role="region"][aria-label]').filter({ hasText: /sign in/i });
    await expect(nudge).toBeVisible({ timeout: 5000 });

    await page.locator('button[aria-label*="ismiss"]').click();
    await expect(nudge).not.toBeVisible();
  });

  test('After dismiss, nudge stays hidden on reload (storage persisted)', async ({ page }) => {
    const href = await getFirstCardHref(page, STAKEHOLDER_PATH);
    if (!href) test.skip();

    await page.goto(href!);
    const nudge = page.locator('[role="region"][aria-label]').filter({ hasText: /sign in/i });
    await expect(nudge).toBeVisible({ timeout: 5000 });
    await page.locator('button[aria-label*="ismiss"]').click();

    await page.reload();
    await expect(nudge).not.toBeVisible();
  });

  test('Nudge shows on solution detail page', async ({ page }) => {
    const href = await getFirstCardHref(page, SOLUTION_PATH);
    if (!href) test.skip();

    await page.goto(href!);
    const nudge = page.locator('[role="region"][aria-label]').filter({ hasText: /sign in/i });
    await expect(nudge).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Detail page login nudge — dismissed entity types', () => {
  test('nudge is absent when entity type already dismissed (stored)', async ({ page }) => {
    const href = await getFirstCardHref(page, STAKEHOLDER_PATH);
    if (!href) test.skip();

    await page.addInitScript(() => {
      window.localStorage.setItem('sp.nudge_dismissed', 'problem,solver,template');
    });
    await page.goto(href!);
    const nudge = page.locator('[role="region"][aria-label]').filter({ hasText: /sign in/i });
    await expect(nudge).not.toBeVisible({ timeout: 3000 });
  });
});
