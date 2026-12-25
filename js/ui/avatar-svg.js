// 캐릭터 SVG — 고양이 / 블록 인물(독자 디자인) + 꾸미기 아이템 레이어
// 레이어 순서: (아이템 뒤쪽 조각) → 기본 몸 → body → face → hat → hand → pet
import { itemById, friendById } from '../core/avatar.js';

const NS = 'http://www.w3.org/2000/svg';
const LAYER_ORDER = ['back', 'body', 'face', 'hat', 'hand', 'pet', 'aura'];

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

// ---------- 스타일(몸 색) ----------
const STYLES = {
  cat: { fur: '#f7ad62', light: '#fde6c8', pink: '#ff9fb2', stripe: '#e08a3c', eye: INK },
  'cat-skin1': { fur: '#aeb6c2', light: '#eef1f5', stripe: '#7f8998' },
  'cat-skin2': { fur: '#4b4a5c', light: '#8a899c', stripe: '#34333f', eye: '#f7d84a' },
  'cat-skin3': { fur: '#fffdf8', light: '#ffeef1', stripe: '#e5dfd6', eye: '#3f8fd0' },
  'cat-skin4': { fur: '#ff9db5', light: '#fff0f3', stripe: '#e8638a', pink: '#ff6f91' },
  'cat-skin5': { fur: '#8fdcc0', light: '#effbf4', stripe: '#4fae8c' },
  'cat-skin6': { fur: '#4a3f8f', light: '#8f7fd8', stripe: '#ff9fe0', eye: '#8ff0ff', space: true },
  blocky: { skin: '#f2c4a0', hair: '#5b3a29', shirt: '#ff8a65', pants: '#6c5b9e', shoe: '#3d3340' },
  'blocky-skin1': { shirt: '#4a90e2', pants: '#2f4a78', shoe: '#e8eef5' },
  'blocky-skin2': { hair: '#25242e', shirt: '#f4f4f4', pants: '#30303c', shoe: '#c93a4b' },
  'blocky-skin3': { hair: '#f2c84b', shirt: '#58b368', pants: '#8a6a45' },
  'blocky-skin4': { hair: '#ff8fbd', shirt: '#b79cf2', pants: '#fff0f6', shoe: '#ff6f9f' },
  'blocky-skin5': { hair: '#46b06a', shirt: '#ffd34d', pants: '#3a7f5a' },
  'blocky-skin6': { hair: '#8f7fd8', skin: '#cbbcf5', shirt: '#33296e', pants: '#4a3f8f', shoe: '#ff9fe0', space: true },
};
// 고양이 종류: 색과 무늬·귀·털 모양. '스타일'을 입으면 색만 바뀌고 모양과 무늬는 남는다
const BREEDS = {
  tuxedo: { fur: '#454456', light: '#ffffff', stripe: '#ffffff', eye: '#9be36f', mark: 'tuxedo' },
  calico: { fur: '#fffaf1', light: '#ffeee2', stripe: '#f2a150', stripe2: '#5a5262', mark: 'calico' },
  siamese: { fur: '#f7ecd9', light: '#fffaf0', stripe: '#7a5546', muzzle: '#b08a78', eye: '#5bb8f2', mark: 'siamese' },
  fold: { fur: '#a9b8cc', light: '#eef3f9', stripe: '#7e90a8', eye: '#f5b544', ears: 'fold' },
  fluffy: { fur: '#fff3e2', light: '#ffffff', stripe: '#ecd2b0', eye: '#58b98c', fluffy: true },
  tabby: { fur: '#a7a9a6', light: '#f1f0ea', stripe: '#5c605f', eye: '#8fd05a', mark: 'tabby' },
  cow: { fur: '#ffffff', light: '#ffeef1', stripe: '#3c3b46', eye: '#5aa9e6', mark: 'cow' },
  tiger: { fur: '#f79a3e', light: '#fffaf0', stripe: '#3d2c26', eye: '#f7d84a', mark: 'tiger' },
  persian: { fur: '#d9cfe6', light: '#f8f4fc', stripe: '#b4a3cb', eye: '#f2a33a', mark: 'persian', fluffy: true },
  lynx: { fur: '#cfa679', light: '#fff6e6', stripe: '#6b4a32', eye: '#6cc7a0', mark: 'lynx', ears: 'tuft' },
  sphynx: { fur: '#f3c6b6', light: '#fbe0d6', stripe: '#d99a88', eye: '#62b8e8', mark: 'sphynx', ears: 'big' },
  raccoon: { fur: '#8d7f78', light: '#efe6dc', stripe: '#3f3734', eye: '#ffcf6b', mark: 'raccoon' },
  heart: { fur: '#fff1e4', light: '#ffffff', stripe: '#f0708f', eye: '#b5596f', mark: 'heart' },
  moon: { fur: '#34406e', light: '#6f7fb8', stripe: '#ffe08a', eye: '#ffe08a', mark: 'moon' },
  leopard: { fur: '#efc27c', light: '#fff1d6', stripe: '#8a5426', eye: '#86cf5c', mark: 'leopard' },
};
// 블록 친구 종류
Object.assign(BREEDS, {
  pigtails: { hair: '#7a4630', shirt: '#ffd34d', pants: '#5aa9e6', shoe: '#ff7fa5', kind: 'pigtails' },
  curly: { skin: '#9a6544', hair: '#2f2320', shirt: '#3fb58f', pants: '#f0ede4', shoe: '#e8574a', kind: 'curly' },
  bear: { skin: '#b07a4c', hair: '#8a5a34', shirt: '#e5533d', pants: '#b07a4c', shoe: '#8a5a34', kind: 'bear' },
  robo: { skin: '#c5d0dc', hair: '#ff8a3d', shirt: '#8ea3ba', pants: '#6f8299', shoe: '#4b5a6e', kind: 'robo' },
  ninja: { hair: '#30344a', shirt: '#3d425c', pants: '#30344a', shoe: '#20222f', belt: '#e5484d', kind: 'ninja' },
  monster: { skin: '#8fd06a', hair: '#7a55c7', shirt: '#7a55c7', pants: '#8fd06a', shoe: '#5f9e42', kind: 'monster' },
});
let look = STYLES.cat; // 지금 그리는 캐릭터의 색(손도 같은 색으로)
const dust = pts => pts.map(([x, y, r, c]) => circle(x, y, r, c || '#fff', { opacity: .9 }));

// ---------- 기본 몸 ----------
const HEAD_R = 'M50 18 A26 26 0 0 1 75.4 38.5 Q64 42 57 35 Q50 29 50 18 Z'; // 머리 오른쪽 위 얼룩
const HEAD_L = 'M44 18.8 A26 26 0 0 0 24.4 40 Q34 41 40 34 Q45 28 44 18.8 Z';
// 무늬: tail·body·head 위에 겹쳐 그린다
const MARKS = {
  tuxedo: () => ({
    tail: path('M83.6 68 Q83 58 78 60 Q80 64 79 68 Z', look.light),
    body: path('M50 66 Q62 68 61 80 Q60 93 50 94 Q40 93 39 80 Q38 68 50 66 Z', look.light),
    head: path('M50 27 Q47 39 40 47 Q31 57 41 66.5 Q50 70.5 59 66.5 Q69 57 60 47 Q53 39 50 27 Z', look.light) }),
  calico: () => ({
    ears: [look.stripe, look.stripe2 || look.stripe],
    tail: [path('M83.6 68 Q83 58 78 60 Q80 64 79 68 Z', look.stripe2 || look.stripe), path('M81 77 Q77 83 71 84.6 L69 79 Q75 77.500 77.600 73 Z', look.stripe)],
    body: [ellipse(38, 80, 6, 7.5, look.stripe), ellipse(63, 84, 5, 6, look.stripe2 || look.stripe)],
    head: [path(HEAD_L, look.stripe), path(HEAD_R, look.stripe2 || look.stripe)] }),
  siamese: () => ({
    ears: [look.stripe, look.stripe], tailFill: look.stripe, paw: look.stripe,
    head: [ellipse(50, 53, 18, 15, look.stripe, { opacity: .25 }), ellipse(50, 55, 13, 11, look.stripe, { opacity: .55 })] }),
  leopard: () => ({
    tail: [[82, 66], [80, 74], [73, 81]].map(([x, y]) => circle(x, y, 1.9, look.stripe)),
    body: [[35, 76], [37, 85], [65, 76], [63, 86]].map(([x, y]) => ellipse(x, y, 2.6, 2, look.stripe)),
    head: [[31, 36], [35, 29], [69, 36], [65, 29], [28, 45], [72, 45]].map(([x, y]) => circle(x, y, 2.3, 'none', { stroke: look.stripe, 'stroke-width': 1.7 })) }),
};
const stroke = (d, w = 2.6) => path(d, 'none', { stroke: look.stripe, 'stroke-width': w, 'stroke-linecap': 'round' });
const HEART = (x, y, k) => `M${x} ${y + 5 * k} C${x - 9 * k} ${y - 1 * k} ${x - 5 * k} ${y - 7 * k} ${x} ${y - 2.5 * k} C${x + 5 * k} ${y - 7 * k} ${x + 9 * k} ${y - 1 * k} ${x} ${y + 5 * k} Z`;
Object.assign(MARKS, {
  tabby: () => ({
    tail: [stroke('M79.500 63 L83.5 64.500'), stroke('M78 71 L83 73'), stroke('M74 78 L78 82')],
    body: [stroke('M32 74 Q36 76 38 75'), stroke('M31 81 Q35 83 38 82'), stroke('M68 74 Q64 76 62 75'), stroke('M69 81 Q65 83 62 82')],
    head: [stroke('M42 21 Q45 27 42 33 M50 19 V30 M58 21 Q55 27 58 33'), stroke('M26 42 L33 44 M26 48 L32 48 M74 42 L67 44 M74 48 L68 48', 2.2)] }),
  cow: () => ({
    ears: [look.stripe, look.fur], tail: path('M83.6 68 Q83 58 78 60 Q80 64 79 68 Z', look.stripe),
    body: [ellipse(36, 78, 6, 8, look.stripe), ellipse(64, 87, 5, 4.5, look.stripe)],
    head: [path(HEAD_L, look.stripe), ellipse(68, 60, 5.5, 4.5, look.stripe), circle(60, 25, 4, look.stripe)] }),
  tiger: () => ({
    tail: [stroke('M79.500 63 L83.5 64.500', 3.4), stroke('M78 71 L83 73', 3.4), stroke('M74 78 L78 82', 3.4)],
    body: [stroke('M31 75 L38 77 M31 83 L38 83 M69 75 L62 77 M69 83 L62 83', 3)],
    head: [ellipse(33, 57, 8, 8, look.light), ellipse(67, 57, 8, 8, look.light), stroke('M43 22 H57 M45 27 H55 M50 20 V33', 2.8), stroke('M25 41 L33 43 M25 47 L31 48 M75 41 L67 43 M75 47 L69 48', 2.8)] }),
  persian: () => ({ head: [ellipse(50, 53, 19, 13, look.light, { opacity: .75 }), stroke('M35 36.500 Q40 34 45 37 M55 37 Q60 34 65 36.500', 2)] }),
  lynx: () => ({
    tail: path('M83.6 68 Q83 58 78 60 Q80 64 79 68 Z', look.stripe),
    body: [[35, 76], [34, 84], [65, 76], [66, 84], [40, 90]].map(([x, y]) => circle(x, y, 1.7, look.stripe)),
    head: [poly('25,50 17,60 27,59 24,67 35,63 33,52', look.light, THIN), poly('75,50 83,60 73,59 76,67 65,63 67,52', look.light, THIN), stroke('M43 23 L45 30 M57 23 L55 30 M29 40 L34 42 M71 40 L66 42', 2)] }),
  sphynx: () => ({
    body: [stroke('M40 73 Q50 77 60 73 M42 77 Q50 80 58 77', 1.4)],
    head: [stroke('M41 25 Q50 21 59 25 M42 29 Q50 25.500 58 29 M44 33 Q50 30 56 33', 1.4)] }),
  raccoon: () => ({
    ears: [look.stripe, look.stripe], paw: look.stripe,
    tail: [stroke('M79 62 L84 63.500', 4), stroke('M77.500 70 L83 72', 4), stroke('M73 77 L77.500 81.500', 4)],
    head: [path('M25 43 Q32 32 44 37 Q50 41 56 37 Q68 32 75 43 Q72 55 61 54 Q53 52 50 46 Q47 52 39 54 Q28 55 25 43 Z', look.stripe), stroke('M50 19 V33', 4)] }),
  heart: () => ({
    ears: [look.stripe, look.stripe], tail: path('M83.6 68 Q83 58 78 60 Q80 64 79 68 Z', look.stripe),
    body: path(HEART(50, 83, 1.1), look.stripe), head: path(HEART(50, 28, 1.25), look.stripe) }),
  moon: () => ({
    tail: [star(81, 64, 2.6, look.stripe), star(76, 77, 2, look.stripe)],
    body: [star(36, 80, 2.4, look.stripe), star(64, 77, 1.8, look.stripe)],
    head: [path('M54 21 A7.500 7.500 0 1 0 57 33 A6 6 0 1 1 54 21 Z', look.stripe), star(33, 33, 1.8, look.stripe), star(68, 32, 2.2, look.stripe)] }),
});
const TAIL = 'M66 86 Q86 86 84 66 Q83 58 78 60 Q80 66 78 72 Q75 80 64 80 Z';
const TAIL_FLUFFY = 'M62 91 Q82 95 91 82 L88 80 Q96 72 92 62 L88 63 Q87 52 78 52 Q70 55 74 64 Q77 74 62 78 Z';
const HEAD_FLUFFY = 'M24.4 39 A26 26 0 0 1 75.6 39 L83 46 L77.500 48.500 L85 56 L77 58 L79 67 L67 65.500 Q59 71 50 71 Q41 71 33 65.500 L21 67 L23 58 L15 56 L22.500 48.500 L17 46 Z';

function catBase() {
  const { fur, light, pink, stripe, eye } = look, m = MARKS[look.mark]?.() || {};
  const [earL, earR] = m.ears || [fur, fur];
  return g({ class: 'base' },
    g({ class: 'av-tail' }, path(look.fluffy ? TAIL_FLUFFY : TAIL, m.tailFill || fur, OUT), m.tail), // 꼬리
    ellipse(50, 80, 20, 16, fur, OUT), // 몸
    m.body, look.mark === 'tuxedo' ? null : look.fluffy ? path('M37 70 L41 86 L45 82 L50 91 L55 82 L59 86 L63 70 Z', light) : ellipse(50, 83, 11, 10, light),
    g({ class: 'av-foot l' }, ellipse(42, 94, 6, 3.5, m.paw || light, THIN)), g({ class: 'av-foot r' }, ellipse(58, 94, 6, 3.5, m.paw || light, THIN)), // 발
    look.ears === 'big' ? [poly('25,40 13,5 47,20', earL, OUT), poly('75,40 87,5 53,20', earR, OUT), poly('27,30 19,12 40,21', pink), poly('73,30 81,12 60,21', pink)] : null, // 큰 귀
    look.ears === 'tuft' ? [poly('23,13 23.500,2 30,12', look.stripe, THIN), poly('77,13 76.500,2 70,12', look.stripe, THIN)] : null, // 귀 끝 털
    ['fold', 'big'].includes(look.ears) ? null : [
      poly('28,32 25,8 46,20', earL, OUT), poly('72,32 75,8 54,20', earR, OUT), // 귀
      poly('31,26 29,14 40,20', pink), poly('69,26 71,14 60,20', pink)],
    look.fluffy ? path(HEAD_FLUFFY, fur, OUT) : circle(50, 44, 26, fur, OUT), // 머리
    m.head, m.head ? circle(50, 44, 26, 'none', OUT) : null,
    look.ears === 'fold' ? [path('M27 32 Q27 16 45 19 Q43 30 30 34 Z', fur, OUT), path('M73 32 Q73 16 55 19 Q57 30 70 34 Z', fur, OUT)] : null, // 앞으로 접힌 귀
    look.mark && look.mark !== 'leopard' ? null : path('M40 22 Q43 28 41 31 M50 19 L50 28 M60 22 Q57 28 59 31', 'none', { stroke: stripe, 'stroke-width': 2, 'stroke-linecap': 'round' }), // 줄무늬
    ellipse(50, 56, look.muzzle ? 10 : 12, look.muzzle ? 7 : 8, look.muzzle || light),
    g({ class: 'av-blink' }, ellipse(40, 44, 5, 6.5, eye, eye === INK ? {} : THIN), ellipse(60, 44, 5, 6.5, eye, eye === INK ? {} : THIN), // 눈
      eye === INK ? null : [ellipse(40, 44, 1.8, 5, INK), ellipse(60, 44, 1.8, 5, INK)],
      circle(41.8, 41.5, 2, '#fff'), circle(61.8, 41.5, 2, '#fff'), circle(38.6, 46.5, 0.9, '#fff'), circle(58.6, 46.5, 0.9, '#fff')),
    look.space ? dust([[31, 36, 1.2], [36, 29, .8, '#ffe38a'], [68, 34, 1.2, '#ffe38a'], [57, 28, .8], [70, 47, .9], [35, 78, 1, '#ffe38a'], [66, 82, 1.1], [81, 72, .8]]) : null,
    ellipse(32, 53, 4.5, 2.8, pink, { opacity: 0.7 }), ellipse(68, 53, 4.5, 2.8, pink, { opacity: 0.7 }), // 볼
    poly('47.5,51 52.5,51 50,54', '#ff7a93'), // 코
    path('M45.5 55.5 Q48 58.5 50 55.5 Q52 58.5 54.5 55.5', 'none', { stroke: INK, 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
    line(22, 50, 34, 52, INK, 1), line(22, 56, 34, 55, INK, 1), line(78, 50, 66, 52, INK, 1), line(78, 56, 66, 55, INK, 1)); // 수염
}

// 머리 모양과 얼굴: behind(머리 뒤) · hair(머리 위) · face(얼굴 전체를 바꿀 때) · chest(가슴 무늬)
const collar = () => path('M44 42 L50 49 L56 42', 'none', { stroke: '#fff', 'stroke-width': 2, 'stroke-linejoin': 'round' });
const dotEyes = () => g({ class: 'av-blink' }, rect(42, 23, 4, 5, INK, { rx: 1.5 }), rect(54, 23, 4, 5, INK, { rx: 1.5 }), rect(43.5, 23.5, 1.3, 1.5, '#fff'), rect(55.5, 23.5, 1.3, 1.5, '#fff'));
const cheeks = () => [rect(38.5, 30, 5, 2.5, '#ff9f9f', { rx: 1.2, opacity: 0.7 }), rect(56.5, 30, 5, 2.5, '#ff9f9f', { rx: 1.2, opacity: 0.7 })];
const smile = () => path('M45 32 Q50 36.5 55 32', 'none', { stroke: INK, 'stroke-width': 1.6, 'stroke-linecap': 'round' });
const KINDS = {
  basic: () => ({ hair: path('M35 22 L35 14 Q35 9 41 9 L59 9 Q65 9 65 14 L65 22 L61 22 L61 16 L48 16 L44 19 L39 16 L39 22 Z', look.hair, THIN) }),
  pigtails: () => ({
    behind: [rect(26, 19, 9, 17, look.hair, { ...THIN, rx: 4 }), rect(65, 19, 9, 17, look.hair, { ...THIN, rx: 4 })],
    hair: [path('M35 24 L35 14 Q35 9 41 9 L59 9 Q65 9 65 14 L65 24 L62 24 Q61 17 50 16 Q39 17 38 24 Z', look.hair, THIN), circle(34, 21, 2.6, '#ff7fa5', THIN), circle(66, 21, 2.6, '#ff7fa5', THIN)],
    chest: path('M50 62 C43 57 45 52 50 55 C55 52 57 57 50 62 Z', '#fff') }),
  curly: () => ({
    hair: [[36, 19], [64, 19], [37, 13], [63, 13], [43, 9.5], [57, 9.5], [50, 8.5]].map(([x, y]) => circle(x, y, 5, look.hair, THIN)).concat(rect(39, 9, 22, 7, look.hair, { rx: 3 })),
    chest: [rect(34.9, 52, 30.2, 4, '#fff'), rect(34.9, 60, 30.2, 4, '#fff')] }),
  bear: () => ({
    behind: [[38, 12], [62, 12]].map(([x, y]) => [circle(x, y, 5.5, look.skin, OUT), circle(x, y, 2.6, '#f3cfa4')]),
    face: [rect(43, 27.5, 14, 10, '#f6dfc0', { rx: 4 }), dotEyes(), rect(47.5, 28.5, 5, 3.2, INK, { rx: 1.5 }), path('M46.5 33.5 Q48.500 35.500 50 33.5 Q51.5 35.5 53.5 33.5', 'none', { stroke: INK, 'stroke-width': 1.3, 'stroke-linecap': 'round' })] }),
  robo: () => ({
    behind: [line(50, 13, 50, 6, INK, 2), circle(50, 5, 3, look.hair, THIN), rect(32, 22, 5, 9, look.hair, { ...THIN, rx: 1.5 }), rect(63, 22, 5, 9, look.hair, { ...THIN, rx: 1.5 })],
    face: [rect(39.5, 18, 21, 17, '#26354a', { ...THIN, rx: 3 }), rect(43, 22, 4, 5, '#6ff0ff', { rx: 1 }), rect(53, 22, 4, 5, '#6ff0ff', { rx: 1 }), path('M45 30.500 H55', 'none', { stroke: '#6ff0ff', 'stroke-width': 1.8, 'stroke-dasharray': '2.2 1.4' })],
    chest: [rect(41, 48, 18, 13, '#e6edf4', { ...THIN, rx: 2 }), circle(46, 54.5, 2.3, '#ff6b5e'), circle(54, 54.5, 2.3, '#ffd34d')] }),
  ninja: () => ({
    behind: [path('M64 19 L77 13 L74 20 L79 25 L64 23 Z', look.belt || look.hair, THIN)],
    face: [rect(36.9, 12.9, 26.2, 26.2, look.hair, { rx: 3 }), rect(38, 21, 24, 9, look.skin, { rx: 3 }), dotEyes(), rect(36, 16, 28, 4.5, look.belt || look.shirt, THIN)],
    chest: [path('M41 42 L55 60 M59 42 L45 60', 'none', { stroke: '#fff', 'stroke-width': 1.8, opacity: .8 }), rect(34, 60, 32, 4.5, look.belt || look.hair, THIN)] }),
  monster: () => ({
    behind: [poly('38,14 35,3 45,12', '#fff3c9', OUT), poly('62,14 65,3 55,12', '#fff3c9', OUT)],
    hair: path('M36 19 L36 14 Q36 11 40 11 L60 11 Q64 11 64 14 L64 19 L60 16 L56 20 L52 16 L48 20 L44 16 L40 20 Z', look.hair, THIN),
    face: [circle(44, 26, 4.2, '#fff', THIN), circle(56, 26, 4.2, '#fff', THIN), circle(44.6, 26.4, 2, INK), circle(56.6, 26.4, 2, INK), path('M43 33 Q50 38 57 33 Z', '#5c2447', THIN), poly('45.5,33.6 48.5,34 47,36', '#fff'), poly('54.5,33.6 51.5,34 53,36', '#fff')],
    chest: [[42, 50], [57, 54], [46, 62]].map(([x, y]) => circle(x, y, 2.6, '#fff', { opacity: .45 })) }),
};

function blockyBase() {
  const { skin, shirt, pants, shoe } = look, k = KINDS[look.kind || 'basic']();
  return g({ class: 'base' },
    g({ class: 'av-foot l' }, rect(36, 70, 13, 22, pants, THIN), rect(35, 88, 15, 6, shoe, { rx: 2 })),
    g({ class: 'av-foot r' }, rect(51, 70, 13, 22, pants, THIN), rect(50, 88, 15, 6, shoe, { rx: 2 })), // 다리
    rect(24, 43, 10, 24, shirt, { ...THIN, rx: 2 }), rect(66, 43, 10, 24, shirt, { ...THIN, rx: 2 }), // 팔
    rect(24.5, 61, 9, 6, skin, { rx: 2 }), rect(66.5, 61, 9, 6, skin, { rx: 2 }), // 손
    k.behind,
    rect(34, 42, 32, 28, shirt, { ...OUT, rx: 3 }), k.chest || collar(), // 몸통
    look.space ? dust([[39, 55, 1.1], [46, 63, .8, '#ffe38a'], [60, 58, 1.2, '#ffe38a'], [55, 66, .8], [41, 78, 1], [58, 82, .9, '#ffe38a'], [28, 50, .8], [71, 53, .9]]) : null,
    rect(36, 12, 28, 28, skin, { ...OUT, rx: 4 }), // 머리
    k.hair, k.face || [dotEyes(), cheeks(), smile()]);
}

// ---------- 아이템 ----------
// 각 아이템: () => ({ back?: Node[], front: Node[] })
const catPaw = () => ellipse(72, 79, 5, 4.5, look.light, THIN);
const blockyHand = () => rect(66.5, 61, 9, 6, look.skin, { rx: 2, ...THIN });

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

// ---------- 두 캐릭터가 함께 쓰는 아이템 ----------
// 고양이 자리에 맞춰 그리고, 블록 친구는 머리·눈·손 위치에 맞게 옮긴다
const FIT = {
  hat: 'translate(50 14) scale(.86 .62) translate(-50 -25)',
  face: 'translate(50 25.5) scale(.6) translate(-50 -44)',
  hand: 'translate(-1 -15)',
};
const babyDragon = (body, dark, belly, wings) => [
    path('M6 82 L-1 72 L1 86 Z M22 82 L30 72 L27 86 Z', wings, THIN), path('M20 94 Q29 97 27 89', 'none', { stroke: dark, 'stroke-width': 3.500, 'stroke-linecap': 'round' }), ellipse(14, 89, 8.500, 8.500, body, OUT), ellipse(14, 91, 5, 6, belly),
    poly('8,69 7,62 12,67', '#ffd34d', THIN), poly('20,69 21,62 16,67', '#ffd34d', THIN), ellipse(14, 75, 10, 8.500, body, OUT), circle(10, 73.500, 1.800, INK), circle(18, 73.500, 1.800, INK), circle(10.600, 72.900, .6, '#fff'), circle(18.600, 72.900, .6, '#fff'),
    circle(12.500, 78, .7, INK), circle(15.500, 78, .7, INK), ellipse(6.800, 77, 1.800, 1.100, '#ffb3a0'), ellipse(21.200, 77, 1.800, 1.100, '#ffb3a0'), ellipse(10, 97, 3, 1.700, dark), ellipse(18, 97, 3, 1.700, dark)];
const SHARED = {
  santa: ['hat', () => [
    path('M29 24 Q34 4 54 4 Q72 5 78 22 Q68 14 66 24 Z', '#e23b3b', OUT), rect(27, 20, 46, 7.5, '#fff', { ...THIN, rx: 3.7 }), circle(78, 23, 4.5, '#fff', THIN)]],
  chef: ['hat', () => [
    path('M34 21 Q24 18 28 9 Q33 2 41 6 Q50 -2 59 6 Q67 2 72 9 Q76 18 66 21 Z', '#fff', OUT), rect(34, 18, 32, 8, '#f3f0ea', { ...THIN, rx: 1.5 }),
    line(44, 11, 45, 17, '#cfc8bd', 1.2), line(56, 11, 55, 17, '#cfc8bd', 1.2)]],
  pirate: ['hat', () => [
    path('M22 24 Q28 4 50 3 Q72 4 78 24 Q50 14 22 24 Z', '#2f2f3d', OUT), path('M25 22.500 Q50 12.500 75 22.500', 'none', { stroke: '#f4bd3c', 'stroke-width': 1.8 }),
    circle(50, 9, 3.4, '#fff'), rect(48.3, 11.3, 3.4, 2.4, '#fff'), circle(48.7, 9, .9, '#2f2f3d'), circle(51.300, 9, .9, '#2f2f3d')]],
  mustache: ['face', () => [
    path('M50 53 Q43 49 37 54 Q33 57 29 53 Q31 62 39 61 Q47 60 50 55.500 Q53 60 61 61 Q69 62 71 53 Q67 57 63 54 Q57 49 50 53 Z', '#5b3a29', THIN)]],
  monocle: ['face', () => [
    circle(60, 44, 9, 'rgba(255,255,255,.3)', { stroke: '#d99a1c', 'stroke-width': 2.6 }), path('M66 51 Q73 60 68 70', 'none', { stroke: '#d99a1c', 'stroke-width': 1.6, 'stroke-dasharray': '2 1.6' }),
    line(56, 40, 59, 38.500, '#fff', 1.6), path('M34 34 Q40 31 45 34', 'none', { stroke: INK, 'stroke-width': 2, 'stroke-linecap': 'round' })]],
  goggles: ['face', () => [
    path('M24 40 L76 40 L76 47 L24 47 Z', '#7b5a3c', THIN), circle(40, 44, 10, '#d99a1c', THIN), circle(60, 44, 10, '#d99a1c', THIN),
    circle(40, 44, 7.2, '#a8e3f5', THIN), circle(60, 44, 7.2, '#a8e3f5', THIN), circle(40, 45, 2.600, INK), circle(60, 45, 2.600, INK),
    line(36, 41, 39, 39, '#fff', 1.8), line(56, 41, 59, 39, '#fff', 1.8)]],
  icecream: ['hand', () => [
    poly('77,62 91,62 84,80', '#e0a458', THIN), line(80, 64, 85, 75, '#b97a35', .9), line(88, 64, 83, 75, '#b97a35', .9),
    circle(79.500, 58, 5.500, '#ff9fc0', THIN), circle(88.500, 58, 5.500, '#fff3d6', THIN), circle(84, 51, 5.500, '#9adbc0', THIN), circle(84, 45, 1.900, '#e23b3b')]],
  magnifier: ['hand', () => [
    line(73, 79, 80, 67, '#8d5a35', 4.500), circle(85, 57, 9.500, 'rgba(190,232,250,.55)', { stroke: '#d99a1c', 'stroke-width': 3 }), path('M79.500 55 Q81 50.500 86 50.500', 'none', { stroke: '#fff', 'stroke-width': 1.800, 'stroke-linecap': 'round' })]],
  guitar: ['hand', () => [
    line(76, 72, 91, 45, '#7b5a3c', 3.600), rect(88.500, 39, 6.500, 7, '#4a3628', { rx: 1.500, transform: 'rotate(29 91.500 42)' }),
    circle(71, 82, 8.500, '#e8703a', THIN), circle(77, 72, 6.500, '#e8703a', THIN), circle(73.500, 78, 3, '#4a3628'), line(70, 84, 90, 47, '#fff', .8)]],
  // 친구: 왼쪽 발치에 선다
  chick: ['pet', () => [
    ellipse(14, 88, 9.500, 8.500, '#ffd94a', OUT), circle(15, 77, 7.500, '#ffd94a', OUT), path('M13 70 Q12 66 15 67 Q17 64 18 69', 'none', { stroke: '#f0b400', 'stroke-width': 1.800, 'stroke-linecap': 'round' }),
    circle(13, 76, 1.200, INK), circle(18.500, 76, 1.200, INK), poly('14,78.500 18,78.500 16,81.500', '#ff8a3c'), path('M8 87 Q11 92 14 87', 'none', { stroke: '#e0a800', 'stroke-width': 1.500 }), line(11, 96, 11, 98, '#ff8a3c', 1.800), line(17, 96, 17, 98, '#ff8a3c', 1.800)]],
  puppy: ['pet', () => [
    path('M4 86 Q0 80 3 77', 'none', { stroke: '#a8713f', 'stroke-width': 3, 'stroke-linecap': 'round' }), ellipse(13, 90, 9.500, 7.500, '#fff6e6', OUT), ellipse(8, 89, 3.500, 3.500, '#a8713f'),
    circle(15, 76, 9, '#fff6e6', OUT), path('M7 71 Q2 74 5 83 Q9 82 9.500 74 Z', '#a8713f', THIN), path('M23 71 Q28 74 25 83 Q21 82 20.500 74 Z', '#a8713f', THIN),
    circle(12, 75, 1.300, INK), circle(18, 75, 1.300, INK), ellipse(15, 78.500, 2, 1.500, INK), path('M15 80 L15 82 Q17 85 18 81', '#ff8fa3', { stroke: INK, 'stroke-width': .8 }), rect(9, 84.500, 12, 2.600, '#e23b3b', { rx: 1.300 })]],
  penguin: ['pet', () => [
    ellipse(14, 83, 10.500, 14, '#34425c', OUT), ellipse(14, 86, 7, 10, '#fff'), circle(11, 78, 3.600, '#fff'), circle(17, 78, 3.600, '#fff'), circle(11.500, 78, 1.300, INK), circle(16.500, 78, 1.300, INK),
    poly('11.500,81 16.500,81 14,84.500', '#ffab2e', THIN), path('M4 82 Q0 88 3 91 M24 82 Q28 88 25 91', 'none', { stroke: '#34425c', 'stroke-width': 3, 'stroke-linecap': 'round' }), ellipse(9.500, 97, 4, 1.800, '#ffab2e'), ellipse(18.500, 97, 4, 1.800, '#ffab2e')]],
  unicorn: ['pet', () => [
    path('M3 90 Q-1 84 4 82', 'none', { stroke: '#b48cf2', 'stroke-width': 3.500, 'stroke-linecap': 'round' }), ellipse(12, 89, 9, 6.500, '#fff', OUT), rect(5, 92, 4, 6, '#fff', { ...THIN, rx: 1.500 }), rect(15, 92, 4, 6, '#fff', { ...THIN, rx: 1.500 }),
    poly('17,69 21,56 22.500,69', '#ffd34d', THIN), path('M11 86 Q8 68 18 68 Q26 68 27 78 Q27 82 22 81 Q20 84 20 88 Z', '#fff', OUT), path('M10 84 Q5 70 15 66 Q12 74 14 82 Z', '#ff9fd0', THIN), path('M14 67 Q20 64 21 71 Q17 68 14 70 Z', '#8fd3ff', THIN),
    circle(20, 75, 1.400, INK), ellipse(17.500, 79, 2, 1.200, '#ffb3c6')]],
  robot: ['pet', () => [
    line(14, 68, 14, 63, INK, 1.500), circle(14, 62, 2.200, '#ff5d73', THIN), rect(4, 67, 20, 15, '#9fc4dc', { ...OUT, rx: 4 }), rect(6.500, 70, 15, 8, '#24364d', { rx: 3 }), circle(10.500, 74, 1.700, '#7dffb0'), circle(17.500, 74, 1.700, '#7dffb0'),
    rect(6.500, 83, 15, 11, '#c7dcea', { ...OUT, rx: 2.500 }), star(14, 88.500, 3, '#ffd34d'), line(4, 85, 2, 91, '#7fa3ba', 2.600), line(24, 85, 26, 91, '#7fa3ba', 2.600), rect(7.500, 94.500, 4.500, 3.500, '#7fa3ba', { rx: 1 }), rect(16, 94.500, 4.500, 3.500, '#7fa3ba', { rx: 1 })]],
  dragon: ['pet', () => babyDragon('#5fc77d', '#4fb36b', '#e6f7c8', '#ff9d5c')],
  kingdragon: ['pet', () => [...babyDragon('#ffce3d', '#e0a010', '#fff6d0', '#ff7a5c'), star(1, 66, 2.500, '#fff3b0'), star(27, 64, 2, '#fff3b0')]],
  kingcrown: ['hat', () => [
    poly('30,25 26,4 39,14 50,-1 61,14 74,4 70,25', '#ffd34d', OUT), rect(29, 20, 42, 6.500, '#c93a4b', { ...THIN, rx: 2 }), circle(50, 14, 3.400, '#4aa8d8', THIN), circle(26.500, 5, 2.200, '#c93a4b', THIN), circle(73.500, 5, 2.200, '#c93a4b', THIN), circle(40, 23.200, 1.500, '#fff'), circle(50, 23.200, 1.500, '#fff'), circle(60, 23.200, 1.500, '#fff')]],
  kingsword: ['hand', () => [
    poly('74,74 82,55 78,54 90,34 87,49 92,50 79,76', '#ffe45c', OUT), line(70, 72, 83, 78, '#c93a4b', 4), line(75, 78, 72, 84, '#7b5a3c', 3.600)]],
};
for (const [id, [slot, art]] of Object.entries(SHARED)) {
  DRAW[`cat-${id}`] = () => ({ front: slot === 'hand' ? [...art(), catPaw()] : art() });
  DRAW[`blocky-${id}`] = () => ({ front: slot === 'pet' ? art() : [g({ transform: FIT[slot] }, art()), slot === 'hand' ? blockyHand() : null].filter(Boolean) });
}
const kingCape = (top, bottom) => ({
  back: [path(`M32 ${top} L12 ${bottom} Q50 ${bottom + 5} 88 ${bottom} L68 ${top} Z`, '#a3213a', OUT), path(`M15 ${bottom - 3} Q50 ${bottom + 2} 85 ${bottom - 3}`, 'none', { stroke: '#ffd34d', 'stroke-width': 2.500 })],
  front: [path(`M31 ${top - 1} Q50 ${top + 9} 69 ${top - 1} L70 ${top + 5} Q50 ${top + 15} 30 ${top + 5} Z`, '#fff', THIN), circle(40, top + 6, 1, INK), circle(60, top + 6, 1, INK), circle(50, top + 9, 3.600, '#4aa8d8', THIN)],
});
Object.assign(DRAW, {
  'cat-kingcape': () => kingCape(64, 94),
  'blocky-kingcape': () => kingCape(42, 90),
  'cat-bell': () => ({ front: [
    path('M32 65 Q50 75 68 65', 'none', { stroke: '#2f7fd1', 'stroke-width': 4.500, 'stroke-linecap': 'round' }), circle(50, 74, 5.500, '#ffcf33', OUT), line(45.500, 74, 54.500, 74, '#b97a10', 1.300), circle(50, 77, 1.300, INK)] }),
  'cat-raincoat': () => ({ front: [
    path('M36 66 Q50 74 64 66 Q74 78 72 93 L28 93 Q26 78 36 66 Z', '#ffd43b', OUT), line(50, 71, 50, 92, '#c99700', 1.500), circle(53.500, 77, 1.400, '#c99700'), circle(53.500, 85, 1.400, '#c99700'),
    path('M33 66 Q50 77 67 66', 'none', { stroke: '#e8b600', 'stroke-width': 4, 'stroke-linecap': 'round' })] }),
  'cat-space': () => ({ front: [
    ellipse(50, 80, 21, 15.500, '#f4f7fb', OUT), path('M32 67 Q50 78 68 67', 'none', { stroke: '#8a9bb0', 'stroke-width': 4.500, 'stroke-linecap': 'round' }), rect(41, 78, 18, 9, '#c9d3df', { ...THIN, rx: 2 }),
    circle(45, 82.500, 1.700, '#ff5d73'), circle(50, 82.500, 1.700, '#ffd34d'), circle(55, 82.500, 1.700, '#4fc3f7'), line(32, 78, 34, 88, '#ff8a3c', 2), line(68, 78, 66, 88, '#ff8a3c', 2)] }),
  'blocky-overalls': () => ({ front: [
    rect(35.500, 55, 29, 15, '#3f6fb5', THIN), rect(36, 69, 13, 19, '#3f6fb5', THIN), rect(51, 69, 13, 19, '#3f6fb5', THIN), rect(41, 50, 18, 9, '#3f6fb5', THIN),
    line(42, 50, 39, 43, '#3f6fb5', 3), line(58, 50, 61, 43, '#3f6fb5', 3), circle(42.500, 51.500, 1.400, '#ffd34d'), circle(57.500, 51.500, 1.400, '#ffd34d'), rect(45, 60, 10, 6, '#335c99', { rx: 1 })] }),
  'blocky-raincoat': () => ({ front: [
    rect(23.500, 43, 11, 18, '#ffd43b', { ...THIN, rx: 2 }), rect(65.500, 43, 11, 18, '#ffd43b', { ...THIN, rx: 2 }), path('M35 42 L65 42 L69 78 L31 78 Z', '#ffd43b', OUT),
    line(50, 44, 50, 77, '#c99700', 1.500), circle(53.500, 52, 1.400, '#c99700'), circle(53.500, 61, 1.400, '#c99700'), circle(53.500, 70, 1.400, '#c99700'), path('M39 43 Q50 51 61 43', 'none', { stroke: '#e8b600', 'stroke-width': 3.500 })] }),
  'blocky-space': () => ({ front: [
    rect(23.500, 43, 11, 18, '#f4f7fb', { ...THIN, rx: 3 }), rect(65.500, 43, 11, 18, '#f4f7fb', { ...THIN, rx: 3 }), rect(36, 69, 13, 19, '#f4f7fb', THIN), rect(51, 69, 13, 19, '#f4f7fb', THIN), rect(34, 42, 32, 28, '#f4f7fb', { ...OUT, rx: 4 }),
    rect(38, 41, 24, 4, '#8a9bb0', { ...THIN, rx: 2 }), rect(41, 51, 18, 10, '#c9d3df', { ...THIN, rx: 2 }), circle(45, 56, 1.700, '#ff5d73'), circle(50, 56, 1.700, '#ffd34d'), circle(55, 56, 1.700, '#4fc3f7'), rect(23.500, 53, 11, 2.500, '#ff8a3c'), rect(65.500, 53, 11, 2.500, '#ff8a3c')] }),
});

// ---------- 등: 고양이는 어깨가 낮고, 블록 친구는 높다 ----------
const both = art => [art, g({ transform: 'translate(100 0) scale(-1 1)' }, art.cloneNode(true))];
const WINGS = {
  angel: () => both(g({}, path('M38 68 Q24 40 4 44 Q0 52 6 56 Q2 62 9 66 Q8 73 16 74 Q20 82 38 76 Z', '#fff', OUT), path('M9 56 Q18 56 25 62 M12 66 Q20 65 27 69', 'none', { stroke: '#c9d8ea', 'stroke-width': 1.8, 'stroke-linecap': 'round' }))),
  butterfly: () => both(g({}, path('M40 68 Q32 40 12 40 Q-2 44 4 60 Q12 70 40 70 Z', '#ff8fc7', OUT), path('M40 70 Q14 70 12 84 Q18 98 32 90 Q38 84 40 70 Z', '#ffc14d', OUT), circle(15, 52, 5, '#fff', { opacity: .75 }), circle(24, 60, 2.6, '#7b5cd6'), circle(22, 83, 3.2, '#fff', { opacity: .75 }))),
  batwing: () => both(g({}, path('M40 72 L26 46 L2 42 Q9 52 5 62 Q13 60 17 69 Q23 66 27 76 Q33 72 40 78 Z', '#5a4a8a', OUT), path('M26 47 L18 68 M26 47 L6 61 M26 47 L28 75', 'none', { stroke: '#3d3163', 'stroke-width': 1.5 }))),
  rainbow: () => both(g({}, ...['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].map((c, i) => path(`M40 ${70 + i * 1.5} Q${22 + i * 2} ${36 + i * 6} ${0 + i * 4} ${42 + i * 6}`, 'none', { stroke: c, 'stroke-width': 6.5, 'stroke-linecap': 'round' })), star(3, 41, 4, '#fff6c2', THIN))),
};
const OTHER_BACK = {
  backpack: () => ({ back: [rect(24, 60, 52, 32, '#e8573f', { ...OUT, rx: 9 }), rect(20, 74, 8, 14, '#c23f2b', { ...THIN, rx: 3 }), rect(72, 74, 8, 14, '#c23f2b', { ...THIN, rx: 3 })],
    front: [path('M36 66 Q33 76 36 86 M64 66 Q67 76 64 86', 'none', { stroke: '#c23f2b', 'stroke-width': 4, 'stroke-linecap': 'round' })] }),
  jetpack: () => ({ back: [...both(g({}, path('M17 91 Q22 108 27 91 Z', '#ff8a3c', { class: 'jet' }), path('M19.500 91 Q22 100 24.500 91 Z', '#ffe066', { class: 'jet' }), path('M14 66 Q22 48 30 66 L30 90 L14 90 Z', '#c9d3df', OUT), rect(14, 72, 16, 5, '#e63946'), circle(22, 65, 2.500, '#4fc3f7', THIN))), rect(28, 68, 44, 9, '#8a9bb0', THIN)],
    front: [path('M37 66 L41 82 M63 66 L59 82', 'none', { stroke: '#5f6f82', 'stroke-width': 3, 'stroke-linecap': 'round' })] }),
};
const BACK_LIFT = 'translate(0 -17)'; // 블록 친구의 어깨 높이
for (const [id, art] of Object.entries({ ...Object.fromEntries(Object.entries(WINGS).map(([k, v]) => [k, () => ({ back: [g({ class: 'flap' }, v())], front: [] })])), ...OTHER_BACK })) {
  DRAW[`cat-${id}`] = art;
  DRAW[`blocky-${id}`] = () => { const a = art(); return { back: [g({ transform: BACK_LIFT }, a.back)], front: a.front.length ? [g({ transform: BACK_LIFT }, a.front)] : [] }; };
}

// ---------- 효과: 둘레에서 피어오르는 조각들(움직임은 css/avatar.css) ----------
const heart = (x, y, k, c) => path(`M${x} ${y + 4 * k} C${x - 7 * k} ${y - k} ${x - 4 * k} ${y - 6 * k} ${x} ${y - 2 * k} C${x + 4 * k} ${y - 6 * k} ${x + 7 * k} ${y - k} ${x} ${y + 4 * k} Z`, c, THIN);
const note = (x, y, c) => g({}, line(x + 2.5, y, x + 2.5, y - 10, c, 1.8), path(`M${x + 2.5} ${y - 10} q5 1 5 5`, 'none', { stroke: c, 'stroke-width': 1.8, 'stroke-linecap': 'round' }), ellipse(x, y, 3, 2.3, c));
const bolt = (x, y, k) => poly([[0, -9], [5, -9], [2, -2], [6, -2], [-3, 10], [-1, 1], [-5, 1]].map(([a, b]) => `${x + a * k},${y + b * k}`).join(' '), '#ffe14d', THIN);
const flame = (x, y, k, c) => path(`M${x - 7 * k} ${y} Q${x - 9 * k} ${y - 10 * k} ${x - 2 * k} ${y - 15 * k} Q${x - 2 * k} ${y - 9 * k} ${x + 2 * k} ${y - 21 * k} Q${x + 10 * k} ${y - 10 * k} ${x + 7 * k} ${y} Z`, c);
const floaty = (cls, nodes) => nodes.map((n, i) => g({ class: `fxp ${cls}`, style: `animation-delay:${(-i * .47).toFixed(2)}s` }, n));
const AURAS = {
  hearts: () => ({ front: floaty('rise', [heart(10, 60, 1, '#ff6f91'), heart(91, 40, 1.1, '#ff9db5'), heart(17, 26, .8, '#ff9db5'), heart(84, 14, .8, '#ff6f91'), heart(94, 74, .7, '#ff6f91')]) }),
  bubbles: () => ({ front: floaty('rise', [[10, 66, 5], [92, 52, 6], [15, 32, 4], [86, 20, 5], [95, 80, 3.5], [6, 48, 2.6]].map(([x, y, q]) => g({}, circle(x, y, q, 'rgba(160,220,255,.4)', { stroke: '#5fb4e0', 'stroke-width': 1.2 }), circle(x - q * .35, y - q * .35, q * .25, '#fff')))) }),
  notes: () => ({ front: floaty('rise', [note(9, 58, '#7b5cd6'), note(90, 46, '#e8478b'), note(16, 28, '#2a9d8f'), note(84, 20, '#e07b1a')]) }),
  sparkle: () => ({ front: floaty('blink', [[9, 56, 6], [92, 40, 7], [16, 22, 5], [85, 13, 5], [94, 72, 4], [5, 80, 4], [50, -3, 4]].map(([x, y, q]) => poly(`${x},${y - q} ${x + q * .25},${y - q * .25} ${x + q},${y} ${x + q * .25},${y + q * .25} ${x},${y + q} ${x - q * .25},${y + q * .25} ${x - q},${y} ${x - q * .25},${y - q * .25}`, '#ffd34d', { stroke: '#c98a10', 'stroke-width': .8 }))) }),
  thunder: () => ({ back: [ellipse(50, 56, 47, 46, '#fff3a0', { opacity: .4, class: 'fxp glow' })], front: floaty('zap', [bolt(9, 46, 1), bolt(92, 54, 1), bolt(18, 14, .8), bolt(84, 12, .8)]) }),
  fire: () => ({ back: [ellipse(50, 60, 46, 42, '#ffb347', { opacity: .35, class: 'fxp glow' }), ...floaty('flick', [flame(16, 98, 1.5, '#ff7a2e'), flame(84, 98, 1.5, '#ff7a2e'), flame(30, 98, 2, '#ff5a2e'), flame(70, 98, 2, '#ff5a2e'), flame(6, 98, .9, '#ffb02e'), flame(94, 98, .9, '#ffb02e')])], front: floaty('flick', [flame(14, 99, .8, '#ffe066'), flame(86, 99, .8, '#ffe066'), flame(5, 99, .5, '#ffe066'), flame(95, 99, .5, '#ffe066')]) }),
};
for (const [id, art] of Object.entries(AURAS)) DRAW[`cat-${id}`] = DRAW[`blocky-${id}`] = art;

const EMOTES = ['float', 'sway', 'hop', 'spin', 'robotdance', 'party', 'wave', 'jelly', 'twirl', 'roll'];
const emoteOf = id => EMOTES.find(e => id === `cat-${e}` || id === `blocky-${e}`) || null;
export const hasArt = id => !!(DRAW[id] || STYLES[id] || BREEDS[id] || emoteOf(id));

// friendId: FRIENDS의 id(고양이 종류 또는 'blocky')
export function drawAvatar(friendId, equipped = {}, size = 110) {
  const friend = friendById(friendId), ch = friend.character;
  const svg = s('svg', {
    xmlns: NS, viewBox: '0 0 100 100', width: size, height: size,
    class: `avatar-svg avatar-${ch}`, role: 'img', 'aria-label': friend.name,
  });
  const mine = slot => { const it = equipped?.[slot] ? itemById(equipped[slot]) : null; return it && it.character === ch && it.slot === slot ? it.id : null; };
  const skin = STYLES[mine('skin')];
  look = { ...STYLES[ch], ...BREEDS[friend.id], ...(skin && { eye: STYLES[ch].eye, stripe2: null, muzzle: null, belt: null }), ...skin };
  const parts = [];
  for (const slot of LAYER_ORDER) {
    const id = mine(slot);
    if (!id || !DRAW[id]) continue;
    parts.push({ slot, id, ...DRAW[id]() });
  }
  // 망토는 날개보다 앞에. 친구와 효과는 동작을 따라 하지 않는다
  const back = parts.filter(p => p.back).map(p => g({ class: `layer back-${p.slot}`, 'data-item': p.id }, p.back));
  const front = parts.map(p => g({ class: `layer ${p.slot}`, 'data-item': p.id }, p.front));
  const apart = n => ['pet', 'aura'].some(c => n.classList.contains(c)), behind = n => n.classList.contains('back-aura');
  const emote = emoteOf(mine('emote'));
  svg.append(...back.filter(behind),
    g({ class: emote ? `emote em-${emote}` : 'emote' }, back.filter(n => !behind(n)), ch === 'blocky' ? blockyBase() : catBase(), front.filter(n => !apart(n))),
    ...front.filter(apart));
  return svg;
}
