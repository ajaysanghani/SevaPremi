import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// P3.7 Slice 2 — problem detail re-anatomy (design-language §6.3/§6.4).
// Requires at least one seeded public problem; tests skip gracefully without.

// localePrefix is 'as-needed' — default-locale links render without /en.
async function getFirstProblemHref(page: Page): Promise<string | null> {
  await page.goto('/problems');
  await page
    .locator('a[href*="/problems/"]:not([href$="/problems/new"])')
    .first()
    .waitFor({ timeout: 15_000 })
    .catch(() => {});
  const hrefs = await page.$$eval('a[href*="/problems/"]', (els) =>
    els.map((e) => e.getAttribute('href')),
  );
  return hrefs.find((h): h is string => !!h && !/\/problems\/new$/.test(h)) ?? null;
}

test.describe('Problem detail — happy path', () => {
  test('renders the §6.3 header stack and north-star stepper', async ({ page }) => {
    const href = await getFirstProblemHref(page);
    if (!href) test.skip();

    await page.goto(href!);

    // H1 present (Fraunces title — content assertion only here)
    await expect(page.locator('h1')).toBeVisible();

    // Stepper renders all 6 north-star states
    const stepper = page.locator('ol[aria-label="Progress"]');
    await expect(stepper).toBeVisible();
    await expect(stepper.locator('li')).toHaveCount(6);
    await expect(stepper).toContainText('Reported');
    await expect(stepper).toContainText('Story');

    // Participation blocks present
    await expect(page.getByRole('region', { name: 'Ideas' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Stakeholders' })).toBeVisible();

    // JSON-LD untouched
    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(jsonLd).toContain('"@type":"Article"');
  });

  test('exactly one solid primary visible in the page (§11-1)', async ({ page }) => {
    const href = await getFirstProblemHref(page);
    if (!href) test.skip();

    await page.goto(href!);
    // Page-owned content lives inside <main> (header/tab-bar chrome is outside).
    // Exactly one visible solid-primary fill — the "I can help" action row CTA.
    const solids = page.locator('main [class*="bg-brand-700"]:visible');
    await expect(solids).toHaveCount(1);
    await expect(solids).toHaveText(/i can help/i);
  });

  test('≤ 1 page-owned fixed bar at 360px (anon)', async ({ page }) => {
    const href = await getFirstProblemHref(page);
    if (!href) test.skip();

    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(href!);

    // New single sticky bar present…
    const bar = page.getByRole('toolbar', { name: 'Page actions' });
    await expect(bar).toBeVisible({ timeout: 5000 });
    await expect(bar).toHaveCount(1);

    // …and the legacy login-nudge region is gone (no stacked fixed bars).
    await expect(
      page.locator('[role="region"][aria-label]').filter({ hasText: /sign in/i }),
    ).toHaveCount(0);
  });

  test('a11y: problem detail has no WCAG 2.1 AA violations', async ({ page }) => {
    const href = await getFirstProblemHref(page);
    if (!href) test.skip();

    await page.goto(href!);
    await page.waitForLoadState('networkidle');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    await test.info().attach('axe-report', {
      body: JSON.stringify(results, null, 2),
      contentType: 'application/json',
    });

    expect(
      results.violations,
      `axe violations on problem detail:\n` +
        results.violations.map((v) => `[${v.impact}] ${v.id}: ${v.description}`).join('\n'),
    ).toHaveLength(0);
  });
});

test.describe('Problem detail sticky bar — anonymous visitor (mobile)', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('anon bar shows "Sign in to help" linking to /login?next=<path>', async ({ page }) => {
    const href = await getFirstProblemHref(page);
    if (!href) test.skip();

    await page.goto(href!);
    const signIn = page
      .getByRole('toolbar', { name: 'Page actions' })
      .locator('a')
      .filter({ hasText: /sign in/i });
    await expect(signIn).toBeVisible({ timeout: 5000 });

    const loginHref = await signIn.getAttribute('href');
    expect(loginHref).toMatch(/\/login\?next=/);
    expect(loginHref).toContain(encodeURIComponent(href!));
  });

  test('dismiss hides the bar and persists across reload', async ({ page }) => {
    const href = await getFirstProblemHref(page);
    if (!href) test.skip();

    await page.goto(href!);
    const bar = page.getByRole('toolbar', { name: 'Page actions' });
    await expect(bar).toBeVisible({ timeout: 5000 });

    await bar.getByRole('button', { name: /dismiss/i }).click();
    await expect(bar).not.toBeVisible();

    await page.reload();
    await expect(page.getByRole('toolbar', { name: 'Page actions' })).not.toBeVisible({
      timeout: 5000,
    });
  });

  test('bar absent when problem dismissal is already stored', async ({ page }) => {
    const href = await getFirstProblemHref(page);
    if (!href) test.skip();

    await page.addInitScript(() => {
      window.localStorage.setItem('sp.nudge_dismissed', 'problem,solver,template');
    });
    await page.goto(href!);
    await expect(page.getByRole('toolbar', { name: 'Page actions' })).not.toBeVisible({
      timeout: 3000,
    });
  });
});
