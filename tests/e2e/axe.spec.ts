import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Routes to audit for WCAG 2.1 AA violations
const AUDIT_ROUTES = [
  { path: '/en', name: 'home' },
  { path: '/en/be-a-sevapremi', name: 'be a sevapremi landing' },
  { path: '/en/problems', name: 'problems list' },
  { path: '/en/help', name: 'help centre' },
  { path: '/en/welcome', name: 'welcome / onboarding' },
  { path: '/kids-zero-mobile-phone', name: 'kids zero mobile phone landing' },
];

for (const { path, name } of AUDIT_ROUTES) {
  test(`a11y: ${name} has no WCAG 2.1 AA violations`, async ({ page }) => {
    await page.goto(path);

    // Wait for meaningful content — avoid auditing empty loading states
    await page.waitForLoadState('networkidle');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      // Suppress known false-positives from third-party widgets (maplibre, etc.)
      .exclude('#maplibre-canvas')
      .analyze();

    // Attach full report as a test attachment for review
    await test.info().attach('axe-report', {
      body: JSON.stringify(results, null, 2),
      contentType: 'application/json',
    });

    expect(
      results.violations,
      `axe violations on ${name}:\n` +
        results.violations.map((v) => `[${v.impact}] ${v.id}: ${v.description}`).join('\n'),
    ).toHaveLength(0);
  });
}
