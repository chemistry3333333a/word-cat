// 앱 아이콘 PNG 생성 (외부 의존성 없음): 초록 배경 + 흰 고양이 얼굴
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) { c = (crc ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b] = pixel(x / size, y / size);
      const i = y * (size * 4 + 1) + 1 + x * 4;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const inTri = (px, py, [ax, ay], [bx, by], [cx, cy]) => {
  const s = (p1x, p1y, p2x, p2y, p3x, p3y) => (p1x - p3x) * (p2y - p3y) - (p2x - p3x) * (p1y - p3y);
  const d1 = s(px, py, ax, ay, bx, by), d2 = s(px, py, bx, by, cx, cy), d3 = s(px, py, cx, cy, ax, ay);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};
const GREEN = [88, 204, 2], WHITE = [255, 255, 255], DARK = [43, 43, 43], PINK = [255, 140, 160];
const pixel = (x, y) => {
  const d = (cx, cy) => Math.hypot(x - cx, y - cy);
  if (d(0.38, 0.55) < 0.035 || d(0.62, 0.55) < 0.035) return DARK;      // 눈
  if (inTri(x, y, [0.47, 0.63], [0.53, 0.63], [0.5, 0.67])) return PINK; // 코
  if (d(0.5, 0.58) < 0.25) return WHITE;                                 // 얼굴
  if (inTri(x, y, [0.27, 0.45], [0.3, 0.2], [0.45, 0.36])) return WHITE; // 왼귀
  if (inTri(x, y, [0.73, 0.45], [0.7, 0.2], [0.55, 0.36])) return WHITE; // 오른귀
  return GREEN;
};
for (const s of [192, 512]) writeFileSync(new URL(`../icons/icon-${s}.png`, import.meta.url), png(s, pixel));
console.log('icons written');
