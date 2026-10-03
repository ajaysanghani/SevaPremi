/** @type {import('@lhci/cli').LhciConfig} */
module.exports = {
  ci: {
    collect: {
      settings: {
        throttlingMethod: 'devtools',
        throttling: {
          rttMs: 150,
          throughputKbps: 1638,
          cpuSlowdownMultiplier: 4,
          requestLatencyMs: 150,
          downloadThroughputKbps: 1638,
          uploadThroughputKbps: 675,
        },
        formFactor: 'mobile',
        screenEmulation: {
          mobile: true,
          width: 360,
          height: 640,
          deviceScaleFactor: 2,
          disabled: false,
        },
        // Bypass Vercel Deployment Protection on preview URLs
        extraHeaders: process.env.VERCEL_AUTOMATION_BYPASS_SECRET
          ? { 'x-vercel-protection-bypass': process.env.VERCEL_AUTOMATION_BYPASS_SECRET }
          : {},
      },
      numberOfRuns: 3,
    },
    assert: {
      // No preset — lighthouse:recommended fires on preview-URL noise
      // (redirects, canonical, is-crawlable, bf-cache, Lighthouse 12 insight
      // audits). We assert only the metrics that CLAUDE.md requires.
      assertions: {
        // ── Core Web Vitals (block on regression) ────────────────────────
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],

        // ── Performance (warn only) ───────────────────────────────────────
        'first-contentful-paint': ['warn', { maxNumericValue: 3000 }],
        'total-blocking-time': ['warn', { maxNumericValue: 300 }],
        interactive: ['warn', { maxNumericValue: 5000 }],
        'speed-index': ['warn', { maxNumericValue: 4000 }],

        // ── Accessibility (block — WCAG 2.1 AA is a hard rule) ───────────
        'color-contrast': ['error', { minScore: 1 }],
        'image-alt': ['error', { minScore: 1 }],
        label: ['error', { minScore: 1 }],
        'link-name': ['error', { minScore: 1 }],

        // ── Best-practice warnings ────────────────────────────────────────
        'errors-in-console': ['warn', { minScore: 1 }],
        'uses-optimized-images': ['warn', { minScore: 0 }],
        'uses-webp-images': ['warn', { minScore: 0 }],
        'render-blocking-resources': ['warn', { minScore: 0 }],
      },
    },
  },
};
