import sharp from 'sharp';
import { join } from 'node:path';

/**
 * Size of an image in /public, read at build time. Returns null when the file
 * is remote or missing, so callers can fall back to a default.
 */
export async function imageSize(src?: string) {
  if (!src || !src.startsWith('/')) return null;
  try {
    const { width, height } = await sharp(join(process.cwd(), 'public', decodeURI(src))).metadata();
    return width && height ? { width, height } : null;
  } catch {
    return null;
  }
}

/** Square or portrait images lose the roof or floor when cropped to a wide frame. */
export const isTall = (s: { width: number; height: number } | null) =>
  !!s && s.width / s.height < 1.15;
