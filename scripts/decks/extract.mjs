// Extracts the text of every slide from content/decks/<deck>/<lang>/deck.pptx, in
// presentation order, by reading the OOXML directly (a .pptx is a zip of XML).
// No dependencies: the zip reader below handles the stored/deflate entries
// PowerPoint writes. This is the input for hand-updating the routes' content.ts —
// numbers and sources are copied from here, never paraphrased.
//
//   node scripts/decks/extract.mjs              → writes extracted.json next to each deck.pptx
//   node scripts/decks/extract.mjs --summary    → prints { "<deck>/<lang>": slideCount } only
//   node scripts/decks/extract.mjs --stdout     → prints { "<deck>/<lang>": slides[] }, writes nothing
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SOURCE_ROOT = path.join(REPO_ROOT, 'content', 'decks');

function readZip(file) {
  const buf = readFileSync(file);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error(`${file} is not a zip archive`);
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error(`${file}: bad central directory`);
    const method = buf.readUInt16LE(p + 10);
    const compressed = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    entries.set(name, { method, compressed, local });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return (name) => {
    const e = entries.get(name);
    if (!e) return null;
    const start = e.local + 30 + buf.readUInt16LE(e.local + 26) + buf.readUInt16LE(e.local + 28);
    const raw = buf.subarray(start, start + e.compressed);
    if (e.method === 0) return raw.toString('utf8');
    if (e.method === 8) return inflateRawSync(raw).toString('utf8');
    throw new Error(`${file}: unsupported compression ${e.method} for ${name}`);
  };
}

const decode = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&');

/** Paragraph texts of one slide/notes part, in document order, empty ones dropped. */
function paragraphs(xml) {
  const out = [];
  for (const [, body] of xml.matchAll(/<a:p(?: [^>]*)?>([\s\S]*?)<\/a:p>/g)) {
    const text = [...body.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>|<a:br\/>/g)]
      .map((m) => (m[0] === '<a:br/>' ? '\n' : decode(m[1])))
      .join('')
      .trim();
    if (text) out.push(text);
  }
  return out;
}

export function extractDeck(pptxPath) {
  const read = readZip(pptxPath);
  const presentation = read('ppt/presentation.xml');
  const rels = read('ppt/_rels/presentation.xml.rels');
  if (!presentation || !rels) throw new Error(`${pptxPath}: missing presentation parts`);
  const targets = new Map(
    [...rels.matchAll(/<Relationship [^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [
      m[1],
      m[2],
    ]),
  );
  const ids = [...presentation.matchAll(/<p:sldId [^>]*r:id="([^"]+)"/g)].map((m) => m[1]);
  return ids.map((rid, i) => {
    const target = `ppt/${targets.get(rid)}`;
    const xml = read(target);
    if (!xml) throw new Error(`${pptxPath}: slide part ${target} missing`);
    const slideRels = read(target.replace(/slides\/(slide\d+\.xml)$/, 'slides/_rels/$1.rels'));
    const notesTarget = slideRels?.match(/Target="\.\.\/notesSlides\/([^"]+)"/)?.[1];
    const notesXml = notesTarget ? read(`ppt/notesSlides/${notesTarget}`) : null;
    return {
      n: i + 1,
      text: paragraphs(xml),
      notes: notesXml ? paragraphs(notesXml).filter((t) => !/^\d+$/.test(t)) : [],
    };
  });
}

/** Every content/decks/<deck>/<lang>/deck.pptx, keyed "<deck>/<lang>". */
export function findDecks(root = SOURCE_ROOT) {
  const found = [];
  for (const deck of readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    for (const lang of readdirSync(path.join(root, deck.name), { withFileTypes: true })) {
      const pptx = path.join(root, deck.name, lang.name, 'deck.pptx');
      if (lang.isDirectory() && existsSync(pptx))
        found.push({ key: `${deck.name}/${lang.name}`, pptx });
    }
  }
  return found;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const decks = findDecks();
  if (decks.length === 0) throw new Error(`No deck.pptx under ${SOURCE_ROOT}`);
  const summary = {};
  const full = {};
  const write = !process.argv.includes('--summary') && !process.argv.includes('--stdout');
  for (const { key, pptx } of decks) {
    const slides = extractDeck(pptx);
    summary[key] = slides.length;
    full[key] = slides;
    if (write) {
      const out = path.join(path.dirname(pptx), 'extracted.json');
      writeFileSync(out, `${JSON.stringify({ source: 'deck.pptx', slides }, null, 2)}\n`);
      console.error(`${key}: ${slides.length} slides → ${path.relative(REPO_ROOT, out)}`);
    }
  }
  console.log(JSON.stringify(process.argv.includes('--stdout') ? full : summary));
}
