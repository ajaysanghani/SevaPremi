import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const readBrandFile = (name: string) => readFile(join(process.cwd(), 'public/brand', name));

/**
 * The logo as a data URL for `next/og` images. Read from disk so the images
 * prerender at build time without fetching the production site.
 */
export async function ogLogoSrc(): Promise<string> {
  const png = await readBrandFile('sevapremi.png');
  return `data:image/png;base64,${png.toString('base64')}`;
}

/** Exported at each size, because the fine petals blur when one file is scaled. */
export async function iconResponse(px: 32 | 180): Promise<Response> {
  const png = await readBrandFile(`sevapremi-icon-${px}.png`);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
