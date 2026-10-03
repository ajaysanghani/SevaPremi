import type { ReactNode } from 'react';

// Minimal markdown → JSX for trusted, editorial-authored content (blueprint
// methodology, blueprint outline sections, help articles). Line-based: a
// heading or list marker takes effect on its own line even without a blank
// line before it — seeded content routinely writes `## Head` directly above
// its list. Not a general-purpose parser; no raw HTML, tables or blockquotes.

/**
 * Inline-only markdown (bold / italic / code / links) with no block handling.
 * Exported for callers that own their own block structure — the P4.17 faceted
 * sections render rows as real list items so the lens can filter them, and only
 * need the inline emphasis inside each row.
 */
export function renderInlineMarkdown(text: string): ReactNode[] {
  return renderInline(text);
}

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  // **bold**, *italic*, `code`, [text](href)
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[(.+?)\]\((.+?)\))/g;
  let last = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));

    const full = match[0];
    if (full.startsWith('**')) {
      parts.push(
        <strong key={match.index} className="text-ink font-semibold">
          {match[2]}
        </strong>,
      );
    } else if (full.startsWith('*')) {
      parts.push(<em key={match.index}>{match[3]}</em>);
    } else if (full.startsWith('`')) {
      parts.push(
        <code
          key={match.index}
          className="text-ink rounded bg-black/5 px-1 py-0.5 font-mono text-[0.85em]"
        >
          {match[4]}
        </code>,
      );
    } else if (full.startsWith('[')) {
      const href = match[6] ?? '';
      // Protocol-relative //host counts as external so it can't pose as an
      // internal link and skip noopener.
      const isExternal = /^(https?:)?\/\//i.test(href);
      const resolvedHref = isExternal || href.startsWith('/') ? href : `/help/${href}`;
      parts.push(
        <a
          key={match.index}
          href={resolvedHref}
          className="text-brand-700 hover:text-brand-800 font-medium underline underline-offset-2"
          {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {match[5]}
        </a>,
      );
    }

    last = match.index + full.length;
  }

  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

type Block =
  | { kind: 'h1' | 'h2' | 'h3'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'p'; lines: string[] };

function parseBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];

  const flushPara = () => {
    if (para.length > 0) {
      blocks.push({ kind: 'p', lines: para });
      para = [];
    }
  };

  for (const raw of md.split('\n')) {
    const line = raw.trim();

    if (line === '') {
      flushPara();
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      flushPara();
      const hashes = (heading[1] ?? '#').length;
      const kind = hashes === 1 ? 'h1' : hashes === 2 ? 'h2' : 'h3';
      blocks.push({ kind, text: (heading[2] ?? '').trim() });
      continue;
    }

    // `- item` / `* item` — the space after the marker keeps *italic* safe.
    if (/^[-*]\s+/.test(line)) {
      flushPara();
      const item = line.replace(/^[-*]\s+/, '');
      const prev = blocks[blocks.length - 1];
      if (prev?.kind === 'ul') prev.items.push(item);
      else blocks.push({ kind: 'ul', items: [item] });
      continue;
    }

    if (/^\d+[.)]\s+/.test(line)) {
      flushPara();
      const item = line.replace(/^\d+[.)]\s+/, '');
      const prev = blocks[blocks.length - 1];
      if (prev?.kind === 'ol') prev.items.push(item);
      else blocks.push({ kind: 'ol', items: [item] });
      continue;
    }

    para.push(line);
  }
  flushPara();

  return blocks;
}

export function renderMarkdown(md: string): ReactNode {
  const elements = parseBlocks(md).map((block, i) => {
    switch (block.kind) {
      case 'h1':
        return (
          <h2
            key={i}
            className="font-display text-ink text-title mt-8 font-bold tracking-tight first:mt-0"
          >
            {renderInline(block.text)}
          </h2>
        );
      case 'h2':
        return (
          <h3 key={i} className="text-ink mt-7 flex items-center gap-2.5 first:mt-0">
            <span
              className="bg-sevapremi-saffronRule h-4 w-1 shrink-0 rounded-full"
              aria-hidden="true"
            />
            <span className="font-display text-heading font-bold tracking-tight">
              {renderInline(block.text)}
            </span>
          </h3>
        );
      case 'h3':
        return (
          <h4 key={i} className="text-ink text-subhead mt-5 font-semibold first:mt-0">
            {renderInline(block.text)}
          </h4>
        );
      case 'ul':
        return (
          <ul
            key={i}
            className="text-ink-muted marker:text-saffron-600 mt-3 list-disc space-y-1.5 pl-5"
          >
            {block.items.map((item, j) => (
              <li key={j} className="leading-relaxed">
                {renderInline(item)}
              </li>
            ))}
          </ul>
        );
      case 'ol':
        return (
          <ol
            key={i}
            className="text-ink-muted marker:text-saffron-700 mt-3 list-decimal space-y-1.5 pl-5 marker:font-semibold"
          >
            {block.items.map((item, j) => (
              <li key={j} className="leading-relaxed">
                {renderInline(item)}
              </li>
            ))}
          </ol>
        );
      case 'p':
        return (
          <p key={i} className="text-ink-muted mt-3 leading-relaxed first:mt-0">
            {renderInline(block.lines.join(' '))}
          </p>
        );
    }
  });

  return <>{elements}</>;
}
