import { test, expect, devices } from '@playwright/test';

const PATH_BY_LOCALE: Record<string, { path: string; joinPath: string; headlineRe: RegExp }> = {
  en: {
    path: '/be-a-sevapremi',
    joinPath: '/join',
    headlineRe: /Bano SevaPremi/i,
  },
  hi: {
    path: '/hi/be-a-sevapremi',
    joinPath: '/hi/join',
    headlineRe: /सेवा-प्रेमी/,
  },
};

for (const [locale, { path, joinPath, headlineRe }] of Object.entries(PATH_BY_LOCALE)) {
  test(`[${locale}] hero CTA navigates to /join`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(headlineRe);

    const heroCta = page.getByTestId('join-cta-hero');
    await expect(heroCta).toBeVisible();
    await heroCta.click();

    await page.waitForURL((url) => url.pathname === joinPath);
    expect(new URL(page.url()).pathname).toBe(joinPath);
  });
}

test('mobile sticky CTA bar is visible', async ({ browser }) => {
  const context = await browser.newContext({ ...devices['Pixel 5'] });
  const page = await context.newPage();
  await page.goto('/be-a-sevapremi');

  const sticky = page.getByTestId('sticky-cta');
  await expect(sticky).toBeVisible();

  await context.close();
});

test('desktop hides the sticky CTA bar', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  await page.goto('/be-a-sevapremi');

  const sticky = page.getByTestId('sticky-cta');
  await expect(sticky).toBeHidden();

  await context.close();
});

test('JSON-LD WebPage block is present', async ({ page }) => {
  await page.goto('/be-a-sevapremi');
  const ld = await page.locator('script[type="application/ld+json"]').first().innerText();
  const parsed = JSON.parse(ld);
  expect(parsed['@context']).toBe('https://schema.org');
  expect(Array.isArray(parsed['@graph'])).toBe(true);
  expect(parsed['@graph'].some((n: { '@type': string }) => n['@type'] === 'WebPage')).toBe(true);
});
