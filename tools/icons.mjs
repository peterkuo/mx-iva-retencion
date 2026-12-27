// Crisp MX CFDI % & document badge icon in jade (#1d5c46) and warm cream (#f6f4ee).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = 0x1d5c46;
  const fg = 0xf6f4ee;
  const accent = 0xd6b06b;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;

      // Document outer border frame
      const inDoc = u >= 0.24 && u <= 0.76 && v >= 0.18 && v <= 0.82;
      const isBorder = inDoc && (u < 0.29 || u > 0.71 || v < 0.23 || v > 0.77);

      // Percentage slash & two circles inside document
      const slashDist = distToSegment(u, v, 0.39, 0.62, 0.61, 0.38);
      const c1 = Math.hypot(u - 0.41, v - 0.40);
      const c2 = Math.hypot(u - 0.59, v - 0.60);
      const isPct = slashDist < 0.030 || c1 < 0.052 || c2 < 0.052;

      // Top corner accent bar
      const isTopAccent = u >= 0.24 && u <= 0.76 && v >= 0.18 && v <= 0.245;

      const color = isTopAccent ? accent : (isBorder || isPct ? fg : bg);
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
