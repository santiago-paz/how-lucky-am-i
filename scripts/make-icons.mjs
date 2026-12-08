// Draws the site's icon, a gold light with a faint ring on night blue, into the files browsers and search engines ask for:
//
//   favicon.svg                 the icon itself, for browsers that take SVG
//   favicon.ico                 16, 32 and 48 px; Google shows a site's icon in search results and wants a multiple of 48
//   apple-touch-icon.png        180 px, for a phone's home screen; square, because the phone rounds the corners itself
//   assets/icons/icon-192.png   192 px and 512 px, for site.webmanifest; square, with the light well inside the
//   assets/icons/icon-512.png   middle 80% so a round mask never cuts it
//
// No dependencies: the shapes are simple, so they are drawn here with 8 by 8 samples a pixel and written as PNG.
// Run: npm run build:icons
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = '#070a1c', GOLD = '#ffc14d';
// in a 32 by 32 box: the rounded square, the ring (1 unit wide, 35% gold) and the light
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${BG}"/><circle cx="16" cy="16" r="5" fill="${GOLD}"/><circle cx="16" cy="16" r="10" fill="none" stroke="${GOLD}" stroke-opacity=".35"/></svg>\n`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const [bg, gold] = [rgb(BG), rgb(GOLD)];

// The colour at one point of the 32-unit drawing, as [r, g, b, alpha 0..1].
function paint(u, v, rounded) {
  if (rounded) {
    const cx = Math.min(Math.max(u, 8), 24), cy = Math.min(Math.max(v, 8), 24);
    if ((u - cx) ** 2 + (v - cy) ** 2 > 64) return [0, 0, 0, 0];
  }
  const d = Math.hypot(u - 16, v - 16);
  if (d <= 5) return [...gold, 1];
  if (d >= 9.5 && d <= 10.5) return [0, 1, 2].map((i) => bg[i] + (gold[i] - bg[i]) * 0.35).concat(1);
  return [...bg, 1];
}

// RGBA pixels of the icon at a size, averaged over 8 by 8 samples a pixel.
function draw(size, rounded) {
  const N = 8, px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const c = paint(((x + (i + 0.5) / N) * 32) / size, ((y + (j + 0.5) / N) * 32) / size, rounded);
          r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3];
        }
      }
      const o = (y * size + x) * 4;
      if (a > 0) { px[o] = Math.round(r / a); px[o + 1] = Math.round(g / a); px[o + 2] = Math.round(b / a); }
      px[o + 3] = Math.round((a / (N * N)) * 255);
    }
  }
  return px;
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const byte of buf) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };

function png(size, px) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6; // 8 bits a channel, RGBA
  const rows = Buffer.alloc((size * 4 + 1) * size); // each row starts with filter type 0
  for (let y = 0; y < size; y++) px.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// An .ico file that holds PNG images, which every current browser reads.
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const o = 6 + i * 16;
    head[o] = size; head[o + 1] = size; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(data.length, o + 8); head.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((im) => im.data)]);
}

writeFileSync('favicon.svg', SVG);
writeFileSync('favicon.ico', ico([16, 32, 48].map((size) => ({ size, data: png(size, draw(size, true)) }))));
writeFileSync('apple-touch-icon.png', png(180, draw(180, false)));
mkdirSync('assets/icons', { recursive: true });
for (const size of [192, 512]) writeFileSync(`assets/icons/icon-${size}.png`, png(size, draw(size, false)));
console.log('Wrote favicon.svg, favicon.ico, apple-touch-icon.png and assets/icons/icon-192.png, icon-512.png');
