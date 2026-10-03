import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BlueprintFacetRowsV1 } from '@sevapremi/validators';
import { BlueprintFacetedSection } from './blueprint-faceted-section';
import { ParticipationLensProvider } from './blueprint-participation-lens';

// The no-JS contract, pinned.
//
// The lens seeds its state from searchParams on the server, and every gallery
// card link carries ?age=/?place=. So the dangerous failure mode is that the
// SERVER already filters — which would hand a no-JS reader, a screen reader, or
// a crawler arriving from a filtered gallery a silently TRUNCATED document.
//
// renderToStaticMarkup gives us exactly the SSR pass (no effects run), so these
// assertions are about the real first-paint HTML rather than a proxy for it.

const DATA: BlueprintFacetRowsV1 = {
  v: 1,
  intro: 'Everyone has a rung.',
  rows: [
    { text: 'KIDS_ONLY_ROW', ages: ['kids'] },
    { text: 'SENIORS_ONLY_ROW', ages: ['seniors'] },
    { text: 'VILLAGE_ONLY_ROW', settlements: ['village'] },
    { text: 'MEGA_CITY_ONLY_ROW', settlements: ['mega-city'] },
    { text: 'UNSCOPED_ROW' },
  ],
};

const ALL_ROWS = ['KIDS_ONLY_ROW', 'SENIORS_ONLY_ROW', 'VILLAGE_ONLY_ROW', 'MEGA_CITY_ONLY_ROW'];

function ssr(initialAge: 'kids' | 'seniors' | null, initialPlace: 'village' | 'mega-city' | null) {
  return renderToStaticMarkup(
    <ParticipationLensProvider initialAge={initialAge} initialPlace={initialPlace}>
      <BlueprintFacetedSection data={DATA} groupBy="age" />
    </ParticipationLensProvider>,
  );
}

describe('BlueprintFacetedSection — server render', () => {
  it('emits every row when no lens is applied', () => {
    const html = ssr(null, null);
    for (const row of ALL_ROWS) expect(html).toContain(row);
  });

  it('emits every row EVEN WHEN the lens is pre-applied from the URL', () => {
    // The regression this file exists for. A seniors-in-a-mega-city reader must
    // still receive the kids row and the village row in the HTML — hidden, not
    // absent — or the document is a lie to anyone without JS.
    const html = ssr('seniors', 'mega-city');
    for (const row of ALL_ROWS) {
      expect(html, `${row} missing from SSR HTML — the no-JS document is truncated`).toContain(row);
    }
  });

  it('does not pre-hide anything on the server — hiding is a client-only act', () => {
    // `mounted` is false during SSR, so no `hidden` attribute should be emitted
    // on a row. If this fails, filtering has leaked into the server pass.
    expect(ssr('seniors', 'mega-city')).not.toContain('hidden=""');
  });

  it('renders the intro and keeps rows as real list items', () => {
    const html = ssr(null, null);
    expect(html).toContain('Everyone has a rung.');
    expect((html.match(/<li/g) ?? []).length).toBeGreaterThanOrEqual(ALL_ROWS.length);
  });
});
