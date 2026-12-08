import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const WIDTH = 256;
const HEIGHT = 256;

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function downsampleRgba(srcRgba, srcW, srcH, dstSize) {
  const dst = Buffer.alloc(dstSize * dstSize * 4);
  const blockW = srcW / dstSize;
  const blockH = srcH / dstSize;
  for (let dy = 0; dy < dstSize; dy++) {
    for (let dx = 0; dx < dstSize; dx++) {
      const x0 = Math.floor(dx * blockW);
      const x1 = Math.max(x0 + 1, Math.floor((dx + 1) * blockW));
      const y0 = Math.floor(dy * blockH);
      const y1 = Math.max(y0 + 1, Math.floor((dy + 1) * blockH));
      let rSum = 0;
      let gSum = 0;
      let bSum = 0;
      let aSum = 0;
      let count = 0;
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const i = (sy * srcW + sx) * 4;
          const a = srcRgba[i + 3];
          rSum += srcRgba[i] * a;
          gSum += srcRgba[i + 1] * a;
          bSum += srcRgba[i + 2] * a;
          aSum += a;
          count++;
        }
      }
      const outIdx = (dy * dstSize + dx) * 4;
      const avgA = Math.round(aSum / count);
      if (aSum > 0) {
        dst[outIdx] = Math.round(rSum / aSum);
        dst[outIdx + 1] = Math.round(gSum / aSum);
        dst[outIdx + 2] = Math.round(bSum / aSum);
      }
      dst[outIdx + 3] = avgA;
    }
  }
  return dst;
}

// Standard 32-bit BGRA BMP/DIB frame (required by NSIS makensis & legacy Windows ICO readers)
function encodeBmpIcoFrame(size, rgba) {
  const header = Buffer.alloc(40);
  header.writeUInt32LE(40, 0); // biSize
  header.writeInt32LE(size, 4); // biWidth
  header.writeInt32LE(size * 2, 8); // biHeight (color + AND mask)
  header.writeUInt16LE(1, 12); // biPlanes
  header.writeUInt16LE(32, 14); // biBitCount
  header.writeUInt32LE(0, 16); // biCompression = BI_RGB
  header.writeUInt32LE(size * size * 4, 20); // biSizeImage

  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    const srcY = size - 1 - y; // BMP is bottom-up
    for (let x = 0; x < size; x++) {
      const si = (srcY * size + x) * 4;
      const di = (y * size + x) * 4;
      pixels[di] = rgba[si + 2]; // B
      pixels[di + 1] = rgba[si + 1]; // G
      pixels[di + 2] = rgba[si]; // R
      pixels[di + 3] = rgba[si + 3]; // A
    }
  }

  const maskRowBytes = Math.ceil(size / 32) * 4;
  const andMask = Buffer.alloc(maskRowBytes * size); // 0 = alpha channel controls transparency
  return Buffer.concat([header, pixels, andMask]);
}

function buildMultiResIco(frames) {
  const count = frames.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // 1 = ICO
  header.writeUInt16LE(count, 4);

  const entries = [];
  let offset = 6 + count * 16;

  for (const frame of frames) {
    const entry = Buffer.alloc(16);
    entry[0] = frame.size >= 256 ? 0 : frame.size;
    entry[1] = frame.size >= 256 ? 0 : frame.size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(frame.data.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += frame.data.length;
  }

  return Buffer.concat([header, ...entries, ...frames.map((f) => f.data)]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function roundedRectSDF(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

const rgba = Buffer.alloc(WIDTH * HEIGHT * 4);

for (let y = 0; y < HEIGHT; y++) {
  for (let x = 0; x < WIDTH; x++) {
    const idx = (y * WIDTH + x) * 4;
    const sdfBg = roundedRectSDF(x, y, 127.5, 127.5, 114, 114, 34);
    if (sdfBg > 1.0) {
      rgba[idx] = 0;
      rgba[idx + 1] = 0;
      rgba[idx + 2] = 0;
      rgba[idx + 3] = 0;
      continue;
    }

    const alphaBg = sdfBg > 0 ? Math.max(0, Math.min(1, 1 - sdfBg)) : 1;

    let r = 15,
      g = 23,
      b = 42;

    if (x % 32 === 0 || y % 32 === 0) {
      r = 26;
      g = 38;
      b = 62;
    }

    if (sdfBg > -5 && sdfBg <= -2) {
      r = 59;
      g = 130;
      b = 246;
    }

    const d1 = distToSegment(x, y, 64, 184, 192, 184);
    const d2 = distToSegment(x, y, 64, 184, 64, 72);
    if (Math.min(d1, d2) < 11) {
      r = 226;
      g = 232;
      b = 240;
    }

    const dArc = Math.abs(Math.hypot(x - 102, y - 146) - 38);
    if (dArc < 3.2 && x <= 104 && y >= 144) {
      r = 245;
      g = 158;
      b = 11;
    }

    const dTube1 = distToSegment(x, y, 116, 138, 190, 68);
    const dTube2 = distToSegment(x, y, 144, 152, 202, 96);
    if (Math.min(dTube1, dTube2) < 6.5) {
      r = 56;
      g = 189;
      b = 248;
    }

    const dSaddle = distToSegment(x, y, 116, 138, 144, 152);
    if (dSaddle < 5.5) {
      r = 37;
      g = 99;
      b = 235;
    }

    rgba[idx] = r;
    rgba[idx + 1] = g;
    rgba[idx + 2] = b;
    rgba[idx + 3] = Math.round(alphaBg * 255);
  }
}

const pngBuf = encodePNG(WIDTH, HEIGHT, rgba);
const icoBuf = buildMultiResIco([
  { size: 16, data: encodeBmpIcoFrame(16, downsampleRgba(rgba, WIDTH, HEIGHT, 16)) },
  { size: 32, data: encodeBmpIcoFrame(32, downsampleRgba(rgba, WIDTH, HEIGHT, 32)) },
  { size: 48, data: encodeBmpIcoFrame(48, downsampleRgba(rgba, WIDTH, HEIGHT, 48)) },
  { size: 256, data: pngBuf },
]);

fs.mkdirSync(path.resolve('build'), { recursive: true });
fs.writeFileSync(path.resolve('build', 'icon.png'), pngBuf);
fs.writeFileSync(path.resolve('build', 'icon.ico'), icoBuf);
console.log('Generated build/icon.png (256x256) and multi-res build/icon.ico (16/32/48 BMP + 256 PNG)');
