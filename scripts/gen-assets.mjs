// Generates raster favicon / touch-icon / OG assets from SVG sources using sharp.
// Run: node scripts/gen-assets.mjs
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/** Wrap a PNG buffer in a single-image .ico container (ICO supports PNG entries). */
function pngToIco(pngBuf, size = 32) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // image count
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size % 256, 0); // width (0 => 256)
  entry.writeUInt8(size % 256, 1); // height
  entry.writeUInt8(0, 2); // palette
  entry.writeUInt8(0, 3); // reserved
  entry.writeUInt16LE(1, 4); // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(pngBuf.length, 8); // size
  entry.writeUInt32LE(22, 12); // offset (6 + 16)
  return Buffer.concat([header, entry, pngBuf]);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');

// Logo shapes: the same source the site components use.
const { mark, word } = JSON.parse(readFileSync(join(root, 'src', 'data', 'logo.json'), 'utf8'));
const LOGO = '#a05a32'; // keep in sync with --logo-color in global.css
const LOGO_ON_DARK = '#d08a5f'; // keep in sync with .section--dark --logo-color
const CREAM = '#fdf8f2';

const shape = (s, x, y, width, fill, extra = '') =>
  `<path transform="translate(${x} ${y}) scale(${(width / s.width).toFixed(4)})" fill="${fill}" fill-rule="evenodd" ${extra}d="${s.path}"/>`;

// Icon: the mark alone, slightly thickened so the strokes hold up at 16-32px.
const iconW = 46;
const iconSvg = (rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Arcfinity">
  <rect width="64" height="64" rx="${rx}" fill="${CREAM}"/>
  ${shape(mark, (64 - iconW) / 2, (64 - (iconW * mark.height) / mark.width) / 2, iconW, LOGO, `stroke="${LOGO}" stroke-width="9" stroke-linejoin="round" `)}
</svg>
`;
const favSvg = Buffer.from(iconSvg(12));
const touchSvg = Buffer.from(iconSvg(0)); // iOS rounds the corners itself

// Stacked lockup, for structured data and anywhere a standalone file is needed.
const logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 570" role="img" aria-label="Arcfinity">
  <rect width="640" height="570" fill="${CREAM}"/>
  ${shape(mark, 155, 56, mark.width, LOGO)}
  ${shape(word, 56, 461, word.width, LOGO)}
</svg>
`;

const ogSvg = Buffer.from(
  readFileSync(join(root, 'scripts', 'og-source.svg'), 'utf8').replace(
    '<!-- LOGO -->',
    shape(mark, 96, 90, 210, LOGO_ON_DARK) + shape(word, 350, 164, 470, LOGO_ON_DARK)
  )
);

async function run() {
  mkdirSync(join(pub, 'og'), { recursive: true });

  // OG image (1200x630)
  await sharp(ogSvg).png({ compressionLevel: 9 }).toFile(join(pub, 'og', 'arcfinity-og.png'));

  // Favicon and standalone logo
  writeFileSync(join(pub, 'favicon.svg'), favSvg);
  writeFileSync(join(pub, 'logo.svg'), logoSvg);
  await sharp(Buffer.from(logoSvg), { density: 144 }).resize(1280).png().toFile(join(pub, 'logo.png'));

  // App icons
  await sharp(favSvg, { density: 576 }).resize(192, 192).png().toFile(join(pub, 'android-chrome-192.png'));
  await sharp(favSvg, { density: 576 }).resize(512, 512).png().toFile(join(pub, 'android-chrome-512.png'));
  await sharp(touchSvg, { density: 576 }).resize(180, 180).png().toFile(join(pub, 'apple-touch-icon.png'));

  // favicon.ico — a real ICO container wrapping a 32x32 PNG
  const png32 = await sharp(favSvg, { density: 576 }).resize(32, 32).png().toBuffer();
  writeFileSync(join(pub, 'favicon-32.png'), png32);
  writeFileSync(join(pub, 'favicon.ico'), pngToIco(png32, 32));

  console.log('✓ Generated OG image, favicon.ico and icon assets in /public');
}
run().catch((e) => {
  console.error(e);
  process.exit(1);
});
