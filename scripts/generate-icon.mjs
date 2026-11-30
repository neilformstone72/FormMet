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

const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(1, 4);

const icoEntry = Buffer.alloc(16);
icoEntry[0] = 0;
icoEntry[1] = 0;
icoEntry[2] = 0;
icoEntry[3] = 0;
icoEntry.writeUInt16LE(1, 4);
icoEntry.writeUInt16LE(32, 6);
icoEntry.writeUInt32LE(pngBuf.length, 8);
icoEntry.writeUInt32LE(22, 12);

const icoBuf = Buffer.concat([icoHeader, icoEntry, pngBuf]);

fs.mkdirSync(path.resolve('build'), { recursive: true });
fs.writeFileSync(path.resolve('build', 'icon.png'), pngBuf);
fs.writeFileSync(path.resolve('build', 'icon.ico'), icoBuf);
console.log('Generated build/icon.png and build/icon.ico (256x256)');
