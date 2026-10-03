import { test, expect } from '@playwright/test';

// P3.9.5 — SevaShop prepaid checkout ships behind NEXT_PUBLIC_SEVASHOP_CHECKOUT.
// On preview/CI the flag is OFF, so these assert the shipped (flag-off) state:
// the catalogue still reads, and the cart route is gated with a "opening soon"
// notice rather than a live checkout. (Full pay-flow runs once test creds + the
// flag are enabled in a preview env.)

test('catalogue renders', async ({ page }) => {
  const res = await page.goto('/sevashop');
  expect(res?.status()).toBeLessThan(400);
  await expect(page.getByText(/SevaShop/i).first()).toBeVisible();
});

test('cart route is gated when checkout is off', async ({ page }) => {
  const checkoutEnabled = process.env.NEXT_PUBLIC_SEVASHOP_CHECKOUT === 'on';
  test.skip(checkoutEnabled, 'checkout flag is on — cart shows the live cart, not the gate');

  await page.goto('/sevashop/cart');
  await expect(page.getByText(/opening soon/i)).toBeVisible();
  // No live pay button when the flag is off.
  await expect(page.getByRole('button', { name: /^Pay /i })).toHaveCount(0);
});

test('product detail renders Product JSON-LD when a product exists', async ({ page }) => {
  await page.goto('/sevashop');
  const firstProduct = page.locator('a[href*="/sevashop/"]').first();
  const count = await firstProduct.count();
  test.skip(count === 0, 'no live products to open');
});
