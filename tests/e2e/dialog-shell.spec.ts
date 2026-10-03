import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Guards the dialog-shell primitive (apps/web/components/dialog-shell.tsx):
// every aria-modal dialog portals out to <body> and marks the main app content
// (#app-content-root) `inert` while open, so a screen-reader virtual cursor
// can't wander into the page behind the modal. Regression guard for the
// P3.15 inert-dialog follow-up.
//
// The first test drives the Search overlay alone — its trigger (the header
// search icon) is the one modal trigger visible at every breakpoint, and all
// four nav dialogs share the same primitive, so one is enough to cover the
// open→inert→close round-trip. The second test then targets the part one dialog
// can't reach: the setBackgroundInert ref-count, which only matters when two
// dialogs overlap (Settings + Help) and the first to close must not un-inert
// the page out from under the second.

const CONTENT_ROOT = '#app-content-root';
const SEARCH_DIALOG = 'body > [role="dialog"][aria-label="Search SevaPremi"]';
const SETTINGS_DIALOG = 'body > [role="dialog"][aria-label="Settings"]';
const HELP_DIALOG = 'body > [role="dialog"][aria-label="Help"]';

// Width below Tailwind's `md` (768px) so the md:hidden mobile bottom bar —
// which owns the Settings trigger — is rendered. Desktop Chrome starts wider
// than this, so we resize before driving the Settings sheet.
const MOBILE_VIEWPORT = { width: 375, height: 720 };

// Open the Settings sheet from the mobile bottom bar, retrying the click until
// the sheet actually appears. MobileBottomBar is a client component, so right
// after networkidle the button may be painted but its onClick not yet wired —
// a single click can be swallowed by hydration. Retrying is safe: if the first
// click already opened the sheet, toPass stops; if it was lost, the trigger is
// still uncovered (no backdrop yet) so the retry lands on the button.
async function openSettingsSheet(page: Page) {
  const trigger = page
    .getByRole('navigation', { name: 'Primary mobile actions' })
    .getByRole('button', { name: 'Settings' });
  await expect(async () => {
    await trigger.click();
    await expect(page.locator(SETTINGS_DIALOG)).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 15000 });
}

// Toggle the Help drawer's `?help=` param via the History API. Next's App
// Router patches history.pushState, so this updates useSearchParams (opening or
// closing the drawer) without the full reload a page.goto would cause — which
// would remount the shell and drop any other open dialog's state. Wrapped in a
// retry so a propagation lag re-pushes rather than failing the assertion: the
// Help drawer is always mounted, so we key off its own `inert` flag (present =
// closed, absent = open) rather than presence in the DOM.
async function setHelpDrawer(page: Page, open: boolean) {
  await expect(async () => {
    await page.evaluate((isOpen) => {
      const url = new URL(window.location.href);
      if (isOpen) url.searchParams.set('help', 'getting-started');
      else url.searchParams.delete('help');
      window.history.pushState(null, '', url.toString());
    }, open);
    const help = page.locator(HELP_DIALOG);
    if (open) await expect(help).not.toHaveAttribute('inert', { timeout: 1500 });
    else await expect(help).toHaveAttribute('inert', '', { timeout: 1500 });
  }).toPass({ timeout: 15000 });
}

test.describe('dialog-shell — body portal + inert background', () => {
  test('Search overlay portals to <body> and inerts the page while open', async ({ page }) => {
    await page.goto('/en');
    await page.waitForLoadState('networkidle'); // let the client header hydrate

    const root = page.locator(CONTENT_ROOT);
    await expect(root).toHaveCount(1);
    await expect(root).not.toHaveAttribute('inert'); // closed: not inert

    await page.locator('header').getByRole('button', { name: 'Search' }).click();

    // Dialog is a direct child of <body>, outside the inert subtree…
    await expect(page.locator(SEARCH_DIALOG)).toBeVisible();
    // …and the page content behind it is inert.
    await expect(root).toHaveAttribute('inert', '');

    await page.keyboard.press('Escape');
    await expect(page.locator(SEARCH_DIALOG)).toHaveCount(0);
    await expect(root).not.toHaveAttribute('inert'); // ref-count back to 0
  });

  test('two overlapping dialogs keep the page inert until the LAST one closes', async ({
    page,
  }) => {
    // Directly guards the inertDepth ref-count in dialog-shell.tsx: with two
    // dialogs open, the first to close must NOT un-inert the background — only
    // the last close (depth → 0) removes the attribute. Two *independent*
    // dialogs (separate useInertBackground call-sites) prove the count is shared
    // module state, not per-component.
    //
    // Ordering is forced by two facts about the chrome:
    //  • Each dialog renders a full-viewport backdrop, so a dialog can only be
    //    opened by *click* while nothing covers its trigger. The Settings sheet
    //    (bottom-bar click) must therefore open first; the Help drawer, layered
    //    on top, is opened by toggling its `?help=` URL param instead of a click.
    //  • That param toggle is a soft history nav (not page.goto) so the Settings
    //    sheet's React state — and thus depth 1 — survives. A full reload would
    //    remount the shell and drop it.
    await page.setViewportSize(MOBILE_VIEWPORT); // reveal the md:hidden bottom bar
    await page.goto('/en');
    await page.waitForLoadState('networkidle'); // let the shell + bottom bar hydrate

    const root = page.locator(CONTENT_ROOT);
    await expect(root).toHaveCount(1);
    await expect(root).not.toHaveAttribute('inert'); // closed: not inert (depth 0)

    // ── Dialog #1: the Settings sheet (mobile bottom-bar trigger) → depth 1 ──
    await openSettingsSheet(page);
    await expect(root).toHaveAttribute('inert', '');

    // ── Dialog #2: the Help drawer, layered on top by setting ?help= via a soft
    // history nav (Next's App Router adopts native history changes and updates
    // useSearchParams without a reload) → depth 2 ──
    await setHelpDrawer(page, true);
    await expect(page.locator(SETTINGS_DIALOG)).toBeVisible(); // …Settings still open
    await expect(root).toHaveAttribute('inert', ''); // background inert (depth 2)

    // ── Close ONE (Settings, via its Escape handler) → depth 2 → 1 ──
    await page.keyboard.press('Escape');
    await expect(page.locator(SETTINGS_DIALOG)).toHaveCount(0);
    // The crux: one dialog closed, but Help still holds a ref → STILL inert.
    await expect(page.locator(HELP_DIALOG)).not.toHaveAttribute('inert'); // Help unaffected
    await expect(root).toHaveAttribute('inert', '');

    // ── Close the SECOND (Help) → depth 1 → 0 → inert removed. Toggle the param
    // off the same way it went on, so the close path doesn't depend on Next's
    // router reconciling a history-driven URL it never navigated to itself. ──
    await setHelpDrawer(page, false);
    await expect(root).not.toHaveAttribute('inert'); // ref-count fully unwound
  });

  test('an open modal introduces no WCAG aria-modal / aria-hidden-focus violations', async ({
    page,
  }) => {
    await page.goto('/en');
    await page.waitForLoadState('networkidle');

    await page.locator('header').getByRole('button', { name: 'Search' }).click();
    await expect(page.locator(SEARCH_DIALOG)).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .exclude('#maplibre-canvas')
      .analyze();

    await test.info().attach('axe-report-dialog-open', {
      body: JSON.stringify(results, null, 2),
      contentType: 'application/json',
    });

    expect(
      results.violations,
      `axe violations with dialog open:\n` +
        results.violations.map((v) => `[${v.impact}] ${v.id}: ${v.description}`).join('\n'),
    ).toHaveLength(0);
  });
});
