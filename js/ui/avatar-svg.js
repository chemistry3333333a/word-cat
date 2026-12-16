// 캐릭터 SVG — 고양이 / 블록 인물(독자 디자인) + 꾸미기 아이템 레이어
// 레이어 순서: (아이템 뒤쪽 조각) → 기본 몸 → body → face → hat → hand
import { itemById } from '../core/avatar.js';

const NS = 'http://www.w3.org/2000/svg';
const LAYER_ORDER = ['body', 'face', 'hat', 'hand'];

function s(tag, attrs = {}, ...children) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, String(v));
  for (const c of children.flat(Infinity)) if (c) n.append(c);
  return n;
}
const g = (attrs, ...kids) => s('g', attrs, ...kids);
const rect = (x, y, w, h, fill, extra = {}) => s('rect', { x, y, width: w, height: h, fill, ...extra });
const circle = (cx, cy, r, fill, extra = {}) => s('circle', { cx, cy, r, fill, ...extra });
const ellipse = (cx, cy, rx, ry, fill, extra = {}) => s('ellipse', { cx, cy, rx, ry, fill, ...extra });
const path = (d, fill, extra = {}) => s('path', { d, fill, ...extra });
const poly = (pts, fill, extra = {}) => s('polygon', { points: pts, fill, ...extra });
const line = (x1, y1, x2, y2, stroke, w = 1.5, extra = {}) => s('line', { x1, y1, x2, y2, stroke, 'stroke-width': w, 'stroke-linecap': 'round', ...extra });
function star(cx, cy, r, fill, extra = {}) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return poly(pts.join(' '), fill, extra);
}
// 타원 모양 path 조각 (evenodd 구멍용)
const ovalD = (cx, cy, rx, ry) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0 Z`;

const INK = '#4a3628';
const OUT = { stroke: INK, 'stroke-width': 1.8, 'stroke-linejoin': 'round' };
const THIN = { stroke: INK, 'stroke-width': 1.2, 'stroke-linejoin': 'round' };

// ---------- 기본 몸 ----------
function catBase() {
  const fur = '#f7ad62', light = '#fde6c8', pink = '#ff9fb2';
  return g({ class: 'base' },
    path('M66 86 Q86 86 84 66 Q83 58 78 60 Q80 66 78 72 Q75 80 64 80 Z', fur, OUT), // 꼬리
    ellipse(50, 80, 20, 16, fur, OUT), // 몸
    ellipse(50, 83, 11, 10, light),
    ellipse(42, 94, 6, 3.5, light, THIN), ellipse(58, 94, 6, 3.5, light, THIN), // 발
    poly('28,32 25,8 46,20', fur, OUT), poly('72,32 75,8 54,20', fur, OUT), // 귀
    poly('31,26 29,14 40,20', pink), poly('69,26 71,14 60,20', pink),
    circle(50, 44, 26, fur, OUT), // 머리
    path('M40 22 Q43 28 41 31 M50 19 L50 28 M60 22 Q57 28 59 31', 'none', { stroke: '#e08a3c', 'stroke-width': 2, 'stroke-linecap': 'round' }), // 줄무늬
    ellipse(50, 56, 12, 8, light),
    ellipse(40, 44, 5, 6.5, INK), ellipse(60, 44, 5, 6.5, INK), // 눈
    circle(41.8, 41.5, 2, '#fff'), circle(61.8, 41.5, 2, '#fff'),
    circle(38.6, 46.5, 0.9, '#fff'), circle(58.6, 46.5, 0.9, '#fff'),
    ellipse(32, 53, 4.5, 2.8, pink, { opacity: 0.7 }), ellipse(68, 53, 4.5, 2.8, pink, { opacity: 0.7 }), // 볼
    poly('47.5,51 52.5,51 50,54', '#ff7a93'), // 코
    path('M45.5 55.5 Q48 58.5 50 55.5 Q52 58.5 54.5 55.5', 'none', { stroke: INK, 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
    line(22, 50, 34, 52, INK, 1), line(22, 56, 34, 55, INK, 1), line(78, 50, 66, 52, INK, 1), line(78, 56, 66, 55, INK, 1)); // 수염
}

function blockyBase() {
  const skin = '#f2c4a0', hair = '#5b3a29', shirt = '#ff8a65', pants = '#6c5b9e', shoe = '#3d3340';
  return g({ class: 'base' },
    rect(36, 70, 13, 22, pants, THIN), rect(51, 70, 13, 22, pants, THIN), // 다리
    rect(35, 88, 15, 6, shoe, { rx: 2 }), rect(50, 88, 15, 6, shoe, { rx: 2 }),
    rect(24, 43, 10, 24, shirt, { ...THIN, rx: 2 }), rect(66, 43, 10, 24, shirt, { ...THIN, rx: 2 }), // 팔
    rect(24.5, 61, 9, 6, skin, { rx: 2 }), rect(66.5, 61, 9, 6, skin, { rx: 2 }), // 손
    rect(34, 42, 32, 28, shirt, { ...OUT, rx: 3 }), // 몸통
    path('M44 42 L50 49 L56 42', 'none', { stroke: '#fff', 'stroke-width': 2, 'stroke-linejoin': 'round' }), // 깃
    rect(36, 12, 28, 28, skin, { ...OUT, rx: 4 }), // 머리
    path('M35 22 L35 14 Q35 9 41 9 L59 9 Q65 9 65 14 L65 22 L61 22 L61 16 L48 16 L44 19 L39 16 L39 22 Z', hair, THIN), // 머리카락
    rect(42, 23, 4, 5, INK, { rx: 1.5 }), rect(54, 23, 4, 5, INK, { rx: 1.5 }), // 눈
    rect(43.5, 23.5, 1.3, 1.5, '#fff'), rect(55.5, 23.5, 1.3, 1.5, '#fff'),
    rect(38.5, 30, 5, 2.5, '#ff9f9f', { rx: 1.2, opacity: 0.7 }), rect(56.5, 30, 5, 2.5, '#ff9f9f', { rx: 1.2, opacity: 0.7 }),
    path('M45 32 Q50 36.5 55 32', 'none', { stroke: INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
}

// ---------- 아이템 ----------
// 각 아이템: () => ({ back?: Node[], front: Node[] })
const catPaw = () => ellipse(72, 79, 5, 4.5, '#fde6c8', THIN);
const blockyHand = () => rect(66.5, 61, 9, 6, '#f2c4a0', { rx: 2, ...THIN });

const DRAW = {
  // 고양이 — 모자
  'cat-ribbon': () => ({ front: [
    poly('66,20 56,13 57,27', '#ff6fa5', THIN), poly('66,20 76,13 75,27', '#ff6fa5', THIN), circle(66, 20, 3.5, '#e8478b', THIN)] }),
  'cat-crown': () => ({ front: [
    poly('35,24 34,9 42,16 50,5 58,16 66,9 65,24', '#ffcf33', OUT), rect(35, 21, 30, 4, '#f0b400', THIN),
    circle(50, 15, 2.2, '#ff5a7a'), circle(42, 19, 1.6, '#4fc3f7'), circle(58, 19, 1.6, '#66d17a')] }),
  'cat-wizard': () => ({ front: [
    path('M30 25 L48 1 Q52 -1 54 3 L70 25 Z', '#7b5cd6', OUT), ellipse(50, 25, 25, 4.5, '#5f43b8', OUT),
    star(46, 15, 3, '#ffd84d'), star(57, 9, 2, '#ffd84d'), circle(54, 19, 1.2, '#ffd84d')] }),
  // 고양이 — 얼굴
  'cat-glasses': () => ({ front: [
    circle(40, 44, 8.5, 'rgba(255,255,255,0.25)', { stroke: '#3b3b58', 'stroke-width': 2 }),
    circle(60, 44, 8.5, 'rgba(255,255,255,0.25)', { stroke: '#3b3b58', 'stroke-width': 2 }),
    path('M48.5 43 Q50 41 51.5 43', 'none', { stroke: '#3b3b58', 'stroke-width': 2 }),
    line(31.5, 43, 25, 41, '#3b3b58', 2), line(68.5, 43, 75, 41, '#3b3b58', 2)] }),
  'cat-starglasses': () => ({ front: [
    star(40, 44, 11, 'rgba(255,214,51,0.55)', { stroke: '#f08c00', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
    star(60, 44, 11, 'rgba(255,214,51,0.55)', { stroke: '#f08c00', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
    line(47, 45, 53, 45, '#f08c00', 2)] }),
  'cat-mask': () => ({ front: [
    path(`M27 44 Q27 36 36 36 L64 36 Q73 36 73 44 Q73 52 64 52 L36 52 Q27 52 27 44 Z ${ovalD(40, 44, 5.5, 4.5)} ${ovalD(60, 44, 5.5, 4.5)}`, '#e63946', { ...THIN, 'fill-rule': 'evenodd' }),
    path('M27 42 L20 38 M27 46 L20 50', 'none', { stroke: '#e63946', 'stroke-width': 2.5, 'stroke-linecap': 'round' })] }),
  // 고양이 — 옷
  'cat-scarf': () => ({ front: [
    rect(29, 63, 42, 8, '#e85d75', { ...THIN, rx: 4 }), rect(55, 68, 9, 17, '#e85d75', { ...THIN, rx: 2 }),
    line(56, 74, 63, 74, '#fff', 1.5), line(56, 79, 63, 79, '#fff', 1.5), line(36, 64, 36, 70, '#fff', 1.5), line(44, 64, 44, 70, '#fff', 1.5)] }),
  'cat-cape': () => ({
    back: [path('M32 64 L16 97 L84 97 L68 64 Z', '#8e44ad', OUT), path('M34 66 L22 95 L78 95 L66 66 Z', '#c0392b', { opacity: 0.25 })],
    front: [path('M31 63 Q50 72 69 63 L69 67 Q50 76 31 67 Z', '#8e44ad', THIN), circle(50, 70, 3, '#ffd84d', THIN)] }),
  'cat-hoodie': () => ({ front: [
    ellipse(50, 80, 20.5, 15, '#7cc6a4', OUT), path('M40 86 L60 86 L58 93 L42 93 Z', '#62ad8b', THIN),
    path('M33 68 Q50 76 67 68', 'none', { stroke: '#4e9a78', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    line(46, 72, 45, 80, '#fff', 1.4), line(54, 72, 55, 80, '#fff', 1.4)] }),
  // 고양이 — 손
  'cat-fish': () => ({ front: [
    ellipse(79, 68, 9, 5, '#8fb8de', THIN), poly('88,68 95,63 95,73', '#8fb8de', THIN), circle(74.5, 67, 1.2, INK),
    path('M79 64 Q81 68 79 72', 'none', { stroke: '#5f8fbf', 'stroke-width': 1 }), catPaw()] }),
  'cat-wand': () => ({ front: [
    line(72, 80, 85, 56, '#8d5a35', 3), star(86, 53, 7, '#ffd84d', { stroke: '#f08c00', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }),
    circle(78, 48, 1.2, '#ffd84d'), circle(93, 60, 1, '#ffd84d'), catPaw()] }),
  'cat-balloon': () => ({ front: [
    path('M72 78 Q80 62 86 43', 'none', { stroke: '#777', 'stroke-width': 0.9 }),
    ellipse(86, 32, 8, 10.5, '#ff5d73', THIN), poly('84.5,43.5 87.5,43.5 86,41.5', '#ff5d73'),
    ellipse(83.5, 28, 2, 3, '#fff', { opacity: 0.6 }), catPaw()] }),

  // 블록 인물 — 모자
  'blocky-cap': () => ({ front: [
    path('M34 17 L34 11 Q34 4 42 4 L58 4 Q66 4 66 11 L66 17 Z', '#2a9d8f', OUT), rect(30, 15, 40, 4, '#1f7a6f', { ...THIN, rx: 2 }),
    circle(50, 5, 1.8, '#e9c46a'), rect(46, 8, 8, 5, '#fff', { rx: 1 })] }),
  'blocky-helmet': () => ({ front: [
    rect(30, 6, 40, 38, 'rgba(200,235,255,0.35)', { stroke: '#8a9bb0', 'stroke-width': 2, rx: 11 }),
    path('M35 14 Q37 9 43 9', 'none', { stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }),
    rect(31, 38, 38, 6, '#c9d3df', { ...THIN, rx: 3 }), circle(50, 41, 1.5, '#ff6b6b')] }),
  'blocky-crown': () => ({ front: [
    poly('35,13 35,1 42,7 50,0 58,7 65,1 65,13', '#ffcf33', OUT), rect(35, 10, 30, 4, '#f0b400', THIN),
    circle(50, 7, 2, '#ff5a7a'), circle(41, 10, 1.4, '#4fc3f7'), circle(59, 10, 1.4, '#66d17a')] }),
  // 블록 인물 — 얼굴
  'blocky-glasses': () => ({ front: [
    rect(39.5, 21, 9, 8, 'rgba(255,255,255,0.25)', { stroke: '#3b3b58', 'stroke-width': 1.8, rx: 1.5 }),
    rect(51.5, 21, 9, 8, 'rgba(255,255,255,0.25)', { stroke: '#3b3b58', 'stroke-width': 1.8, rx: 1.5 }),
    line(48.5, 24, 51.5, 24, '#3b3b58', 1.8), line(39.5, 23, 36, 22, '#3b3b58', 1.8), line(60.5, 23, 64, 22, '#3b3b58', 1.8)] }),
  'blocky-sunglasses': () => ({ front: [
    rect(38.5, 21, 10.5, 7, '#222', { rx: 2 }), rect(51, 21, 10.5, 7, '#222', { rx: 2 }), line(48, 23, 52, 23, '#222', 2),
    line(40, 22.5, 43, 22.5, '#fff', 1, { opacity: 0.7 }), line(52.5, 22.5, 55.5, 22.5, '#fff', 1, { opacity: 0.7 })] }),
  'blocky-headset': () => ({ front: [
    path('M33 24 L33 16 Q33 5 50 5 Q67 5 67 16 L67 24', 'none', { stroke: '#3d3340', 'stroke-width': 3, 'stroke-linecap': 'round' }),
    rect(30, 19, 7, 11, '#ff6b6b', { ...THIN, rx: 2 }), rect(63, 19, 7, 11, '#ff6b6b', { ...THIN, rx: 2 }),
    path('M33 30 Q35 36 43 35', 'none', { stroke: '#3d3340', 'stroke-width': 1.6, 'stroke-linecap': 'round' }), circle(44, 35, 1.8, '#3d3340')] }),
  // 블록 인물 — 옷
  'blocky-jacket': () => ({ front: [
    rect(24, 43, 10, 18, '#6a994e', { ...THIN, rx: 2 }), rect(66, 43, 10, 18, '#6a994e', { ...THIN, rx: 2 }),
    path('M34 45 Q34 42 37 42 L47 42 L47 70 L34 70 Z', '#6a994e', OUT), path('M66 45 Q66 42 63 42 L53 42 L53 70 L66 70 Z', '#6a994e', OUT),
    path('M47 42 L43 50 L47 54', '#557d3e', THIN), path('M53 42 L57 50 L53 54', '#557d3e', THIN),
    rect(37, 60, 6, 4, '#557d3e', { rx: 1 }), rect(57, 60, 6, 4, '#557d3e', { rx: 1 })] }),
  'blocky-hoodie': () => ({ front: [
    rect(24, 43, 10, 18, '#9b5de5', { ...THIN, rx: 2 }), rect(66, 43, 10, 18, '#9b5de5', { ...THIN, rx: 2 }),
    rect(34, 42, 32, 28, '#9b5de5', { ...OUT, rx: 3 }), path('M38 42 Q50 50 62 42', 'none', { stroke: '#7d43c4', 'stroke-width': 3 }),
    path('M40 58 L60 58 L58 67 L42 67 Z', '#8549d0', THIN), line(46, 46, 46, 53, '#fff', 1.3), line(54, 46, 54, 53, '#fff', 1.3)] }),
  'blocky-armor': () => ({ front: [
    rect(34, 42, 32, 28, '#b8c4d0', { ...OUT, rx: 3 }), path('M38 45 L62 45 L60 60 L50 66 L40 60 Z', '#dfe6ee', THIN),
    path('M50 48 L50 61 M45 53 L55 53', 'none', { stroke: '#e63946', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
    rect(22, 41, 14, 8, '#98a6b5', { ...THIN, rx: 3 }), rect(64, 41, 14, 8, '#98a6b5', { ...THIN, rx: 3 }),
    rect(34, 65, 32, 5, '#7b5a3c', THIN), rect(47.5, 65, 5, 5, '#ffcf33', THIN)] }),
  // 블록 인물 — 손
  'blocky-sword': () => ({ front: [
    path('M69 60 L69 36 L71 32 L73 36 L73 60 Z', '#dfe6ee', THIN), line(71, 37, 71, 57, '#fff', 0.9),
    rect(64, 58, 14, 3, '#ffcf33', THIN), rect(69.5, 61, 3, 7, '#8d5a35'), blockyHand()] }),
  'blocky-book': () => ({ front: [
    rect(69, 52, 17, 14, '#fff', THIN), rect(68, 51, 17, 14, '#3a86ff', { ...THIN, rx: 1 }),
    rect(71, 55, 11, 2, '#fff', { rx: 1 }), rect(71, 59, 7, 1.5, '#fff', { rx: 0.7 }), blockyHand()] }),
  'blocky-skateboard': () => ({ front: [
    rect(78, 38, 9, 44, '#ff9f1c', { ...THIN, rx: 4.5 }), rect(80, 42, 5, 36, '#ffbf69', { rx: 2.5 }),
    circle(77, 46, 2, '#3d3340'), circle(88, 46, 2, '#3d3340'), circle(77, 74, 2, '#3d3340'), circle(88, 74, 2, '#3d3340'),
    blockyHand()] }),
};

export function drawAvatar(character, equipped = {}, size = 110) {
  const ch = character === 'blocky' ? 'blocky' : 'cat';
  const svg = s('svg', {
    xmlns: NS, viewBox: '0 0 100 100', width: size, height: size,
    class: `avatar-svg avatar-${ch}`, role: 'img', 'aria-label': ch === 'blocky' ? '블록 친구' : '고양이',
  });
  const parts = [];
  for (const slot of LAYER_ORDER) {
    const id = equipped && equipped[slot];
    const item = id ? itemById(id) : null;
    if (!item || item.character !== ch || item.slot !== slot || !DRAW[id]) continue;
    parts.push({ slot, id, ...DRAW[id]() });
  }
  const back = parts.filter(p => p.back).map(p => g({ class: `layer back ${p.slot}`, 'data-item': p.id }, p.back));
  const front = parts.map(p => g({ class: `layer ${p.slot}`, 'data-item': p.id }, p.front));
  svg.append(...back, ch === 'blocky' ? blockyBase() : catBase(), ...front);
  return svg;
}
