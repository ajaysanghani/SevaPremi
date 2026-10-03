import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderMarkdown } from './markdown';

// Regression tests for the P4.15 line-based rewrite. The old renderer split
// on blank lines only, so seeded content shaped `## Head\n- item` rendered
// the whole run inside the heading with literal `- ` and `**` markers.

const html = (md: string) => renderToStaticMarkup(<>{renderMarkdown(md)}</>);

describe('renderMarkdown', () => {
  it('splits a heading from a list that starts on the next line (no blank line)', () => {
    const out = html('## Pre-requisites\n- A community anchor\n- A confidential venue');
    expect(out).toContain('Pre-requisites');
    expect(out).toContain('<ul');
    expect((out.match(/<li/g) ?? []).length).toBe(2);
    // The heading element contains only its own text, not the list.
    expect(out).not.toMatch(/<h3[^>]*>(?:(?!<\/h3>).)*community anchor/);
    expect(out).not.toContain('- A community anchor');
  });

  it('parses numbered steps with bold lead-ins directly under a heading', () => {
    const out = html(
      '## Step-by-step\n1. **Facilitator selection** (week 1). Interview candidates.\n2. **Training** (weeks 2–5). Run sessions.',
    );
    expect(out).toContain('<ol');
    expect((out.match(/<li/g) ?? []).length).toBe(2);
    expect(out).toContain('<strong');
    expect(out).toContain('Facilitator selection');
    expect(out).not.toContain('**');
    // No literal "1." marker left inside a list item.
    expect(out).not.toMatch(/<li[^>]*>\s*\d+[.)]/);
  });

  it('still renders blank-line separated paragraphs, joining soft-wrapped lines', () => {
    const out = html('First line\ncontinues here.\n\nSecond paragraph.');
    expect((out.match(/<p/g) ?? []).length).toBe(2);
    expect(out).toContain('First line continues here.');
  });

  it('renders inline code, links and italics', () => {
    const out = html('Run `pnpm dev` and read [the guide](/help/start) with *care*.');
    expect(out).toContain('<code');
    expect(out).toContain('href="/help/start"');
    expect(out).toContain('<em>care</em>');
  });

  it('supports * bullets and n) numbering without eating *italic*', () => {
    const out = html('* first\n* second\n\n1) step one\n\n*emphasis* leads this paragraph');
    expect(out).toContain('<ul');
    expect(out).toContain('<ol');
    expect(out).toContain('<em>emphasis</em>');
  });

  it('applies inline formatting inside headings', () => {
    const out = html('## What this is **NOT**');
    expect(out).toContain('<strong');
    expect(out).not.toContain('**');
  });

  it('renders the seeded methodology shape without leaking markdown syntax', () => {
    const out = html(
      '## Outcome\nAt least two circles running.\n\n## Common failure modes\n- Letting the facilitator drift — circles become therapy-lite.\n- Skipping the clinical fallback.\n\n## What this is NOT\n- Group therapy. Facilitators are **NOT** counsellors.',
    );
    expect(out).not.toContain('##');
    expect(out).not.toContain('**');
    expect(out).not.toContain('- ');
    expect((out.match(/<h3/g) ?? []).length).toBe(3);
    expect((out.match(/<ul/g) ?? []).length).toBe(2);
  });
});
