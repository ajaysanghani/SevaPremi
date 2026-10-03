// Turns the slide-1 render from build.ps1 into the only public deck assets:
// apps/web/public/decks/<deck>/<lang>/og.png (1200x630 centre crop) and qr.png.
// Anything else in that folder is deleted — the source .pptx lives in content/decks/
// and nothing is downloadable (plan §3S).
//
// Web-only translations (no .pptx: Marathi, Gujarati) get qr.png only — their pages
// reuse the English og.png. `--web-only` writes just those and needs no PowerPoint.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PUBLIC_ROOT = path.join(REPO_ROOT, 'apps', 'web', 'public', 'decks');
// Must match build.ps1's default -RenderRoot ($env:TEMP\sevapremi-decks-render).
const RENDER_ROOT = path.join(tmpdir(), 'sevapremi-decks-render');
const SITE_URL = 'https://www.sevapremi.com';

// sharp is not a root dependency; it ships with next in apps/web.
const webRequire = createRequire(
  createRequire(path.join(REPO_ROOT, 'apps', 'web', 'package.json')).resolve('next/package.json'),
);
const sharp = webRequire('sharp');

const ROUTES = {
  'pocket-superpower/en': 'smart-human',
  'pocket-superpower/hi': 'smart-manav',
};

// Languages with no source deck — translated on the web from the English page.
const WEB_ONLY_ROUTES = {
  'pocket-superpower/mr': 'smart-manoos',
  'pocket-superpower/gu': 'smart-manas',
};

const PUBLIC_FILES = new Set(['og.png', 'qr.png']);
const MB = 1024 * 1024;
const SOURCE_LIMIT = 15 * MB;
const OG = { width: 1200, height: 630 };
const QR_SIZE = 1024;

const fmt = (bytes) =>
  bytes >= MB ? `${(bytes / MB).toFixed(2)} MB` : `${(bytes / 1024).toFixed(0)} KB`;

const writeQr = async (outDir, route) => {
  const qrUrl = `${SITE_URL}/${route}?ref=qr`;
  await QRCode.toFile(path.join(outDir, 'qr.png'), qrUrl, {
    type: 'png',
    width: QR_SIZE,
    margin: 4,
    errorCorrectionLevel: 'M',
  });
  return qrUrl;
};

const rows = [];
const failures = [];

for (const [rel, route] of Object.entries(WEB_ONLY_ROUTES)) {
  const outDir = path.join(PUBLIC_ROOT, ...rel.split('/'));
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) {
    if (entry !== 'qr.png') rmSync(path.join(outDir, entry), { recursive: true, force: true });
  }
  const qrUrl = await writeQr(outDir, route);
  rows.push({
    deck: rel,
    slides: '(web-only)',
    pptx: '—',
    og: '(uses en)',
    qr: fmt(statSync(path.join(outDir, 'qr.png')).size),
    qrUrl,
  });
}

const webOnly = process.argv.includes('--web-only');
const manifestPath = path.join(RENDER_ROOT, 'manifest.json');
if (!webOnly && !existsSync(manifestPath)) {
  throw new Error(`No render manifest at ${manifestPath} — run scripts/decks/build.ps1 first`);
}
const manifest = webOnly ? [] : JSON.parse(readFileSync(manifestPath, 'utf8').replace(/^﻿/, ''));

for (const { rel, slides, cover, pptx } of manifest) {
  const route = ROUTES[rel];
  if (!route)
    throw new Error(`No route configured for deck "${rel}" in scripts/decks/optimize.mjs`);

  const outDir = path.join(PUBLIC_ROOT, ...rel.split('/'));
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) {
    if (!PUBLIC_FILES.has(entry))
      rmSync(path.join(outDir, entry), { recursive: true, force: true });
  }

  const og = await sharp(cover)
    .resize(OG.width, OG.height, { fit: 'cover', position: 'centre' })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, 'og.png'));
  if (og.width !== OG.width || og.height !== OG.height) {
    throw new Error(`${rel}/og.png came out ${og.width}x${og.height}`);
  }

  const qrUrl = await writeQr(outDir, route);

  const pptxBytes = statSync(pptx).size;
  if (pptxBytes > SOURCE_LIMIT)
    failures.push(`${rel}/deck.pptx is ${fmt(pptxBytes)} (limit 15 MB)`);

  const left = readdirSync(outDir).sort();
  if (left.join(',') !== 'og.png,qr.png') throw new Error(`${rel}: public folder holds ${left}`);

  rows.push({
    deck: rel,
    slides,
    pptx: fmt(pptxBytes),
    og: fmt(statSync(path.join(outDir, 'og.png')).size),
    qr: fmt(statSync(path.join(outDir, 'qr.png')).size),
    qrUrl,
  });
}

console.table(rows);

if (failures.length > 0) {
  console.error(`\nSize budget exceeded:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
