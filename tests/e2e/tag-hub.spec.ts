import { test, expect } from '@playwright/test';

const TAGS = ['food', 'water', 'health'];
const LOCALES = ['en', 'hi'];

for (const locale of LOCALES) {
  for (const slug of TAGS) {
    test(`[${locale}] /tags/${slug} returns 200 with the 3 fixed tabs`, async ({ page }) => {
      const response = await page.goto(`/${locale}/tags/${slug}`);
      expect(response?.status()).toBe(200);

      const heading = page.getByRole('heading', { level: 1 });
      await expect(heading).toContainText('#' + slug);

      const tablist = page.getByRole('tablist');
      await expect(tablist).toBeVisible();

      const tabLinks = tablist.getByRole('tab');
      await expect(tabLinks).toHaveCount(3);

      await expect(page.getByText(/something went wrong/i)).not.toBeVisible();
    });
  }
}

test('JSON-LD DefinedTerm is emitted on the tag hub page', async ({ page }) => {
  await page.goto('/en/tags/food');
  const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
  expect(ld).toBeTruthy();
  const json = JSON.parse(ld ?? '{}');
  expect(json['@type']).toBe('DefinedTerm');
  expect(json.termCode).toBe('food');
});

test('the District tab honours search params', async ({ page }) => {
  await page.goto('/en/tags/food?tab=district&view=city');
  const districtTab = page.getByRole('tab', { name: /district/i });
  await expect(districtTab).toHaveAttribute('aria-selected', 'true');
});

test('non-existent tag slug renders the 404 page', async ({ page }) => {
  // Status code can be 404 (server-side notFound()) or 200 (rendered through
  // the locale router); the contract is that the not-found page shows.
  await page.goto('/en/tags/this-tag-does-not-exist-zzz');
  await expect(page.getByRole('heading', { name: /tag not found/i })).toBeVisible();
});

test('/tags chip links route to /tags/<slug> not /problems?tag=', async ({ page }) => {
  await page.goto('/en/tags');
  const firstChip = page.locator('a[href*="/tags/"]').filter({ hasNotText: 'all' }).first();
  await expect(firstChip).toBeVisible();
  const href = await firstChip.getAttribute('href');
  expect(href).toMatch(/\/tags\/[a-z0-9-]+$/);
  expect(href).not.toContain('?tag=');
});
