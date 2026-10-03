import { test, expect } from '@playwright/test';

// Happy-path for the P4.7 home "participation" sections (Slice C2).
// Runs under both the chromium (desktop) and mobile-chrome (Pixel 5) projects,
// so the mandala's responsive swap is exercised on real viewports.
// axe/WCAG coverage of `/en` lives in axe.spec.ts and picks these sections up.

test.describe('Home — P4.7 participation sections', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en');
    await page.waitForLoadState('networkidle');
  });

  test('mandala renders with the replicable-solutions heading', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: /making local solutions replicable/i }),
    ).toBeVisible();
  });

  test('mandala adapts: SVG on desktop, readable tiles on mobile', async ({ page }) => {
    const width = page.viewportSize()?.width ?? 1280;
    const section = page.locator('section[aria-labelledby="mandala-heading"]');
    if (width < 640) {
      // Mobile: the six participant tiles carry real, readable DOM text (the A.1 fix),
      // and the scaled-down SVG is dropped entirely.
      await expect(section.getByText('Citizens & Change Leaders')).toBeVisible();
      await expect(section.locator('svg[role="img"]')).toBeHidden();
    } else {
      await expect(section.locator('svg[role="img"]')).toBeVisible();
    }
  });

  test('blueprints rail is promoted with its new title (when blueprints exist)', async ({
    page,
  }) => {
    // Data-dependent: the rail hides when no blueprints are published (e.g. an
    // unseeded env). Assert visibility only when present — same pattern as the
    // existing carousel test.
    const heading = page.getByRole('heading', { name: /proven fixes, ready to adapt/i });
    if ((await heading.count()) > 0) {
      await expect(heading).toBeVisible();
    }
  });

  test('solvers rail shows a faces heading (when solvers are listed)', async ({ page }) => {
    const heading = page.getByRole('heading', { name: /people who make solutions real/i });
    if ((await heading.count()) > 0) {
      await expect(heading).toBeVisible();
    }
  });

  test('ways-to-participate grid lists all six entry points', async ({ page }) => {
    const section = page.locator('section[aria-labelledby="home-participate"]');
    await expect(section.getByRole('heading', { name: /ways to participate/i })).toBeVisible();
    for (const label of [
      'Report a problem',
      'Adopt a blueprint',
      'Join an Action Circle',
      'Become a SevaSaathi Fellow',
      'Start a CoCreation Hub',
      'Partner as an NGO or expert',
    ]) {
      await expect(section.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test('a participate card navigates to its route', async ({ page }) => {
    const section = page.locator('section[aria-labelledby="home-participate"]');
    await section.getByText('Report a problem', { exact: true }).click();
    await expect(page).toHaveURL(/\/problems(?:$|[/?#])/);
  });
});
