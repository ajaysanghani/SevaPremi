import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * The logo as a data URL for `next/og` images. Read from disk so the images
 * prerender at build time without fetching the production site.
 */
export async function ogLogoSrc(): Promise<string> {
  const png = await readFile(join(process.cwd(), 'public/brand/sevapremi-logo.png'));
  return `data:image/png;base64,${png.toString('base64')}`;
}
