// 화면 효과: 캔버스 한 장 위의 종잇조각·별·꽃잎·불꽃·풍선. 효과가 없을 때는 캔버스도 반복도 없다.
import { pickParty } from '../core/cheer.js';

let settings = {};
// 화면 효과를 끄면 캐릭터의 동작과 효과(css)도 멈춘다
export function setFxSettings(s) { settings = s; globalThis.document?.documentElement.classList.toggle('no-fx', s.effects === false); }
export const calm = () => settings.effects === false || matchMedia('(prefers-reduced-motion: reduce)').matches;

const PAPER = ['#f2b32e', '#ef8f55', '#e2607f', '#4fa5c0', '#4fc08a', '#8f8ae6', '#fff6dc'];
const MAX = 320;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

let canvas = null, g = null, parts = [], raf = 0, last = 0;

function resize() {
  const k = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * k;
  canvas.height = innerHeight * k;
  g.setTransform(k, 0, 0, k, 0, 0);
}

function add(list) {
  if (calm()) return;
  parts.push(...list.slice(0, Math.max(0, MAX - parts.length)));
  if (raf || !parts.length) return;
  canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  g = canvas.getContext('2d');
  document.body.append(canvas);
  resize();
  addEventListener('resize', resize);
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

export function clear() {
  parts = [];
  cancelAnimationFrame(raf);
  raf = 0;
  removeEventListener('resize', resize);
  canvas?.remove();
  canvas = null;
}

function frame(now) {
  const dt = Math.max(0, Math.min(0.04, (now - last) / 1000)); // 첫 프레임 시각은 시작 시각보다 이를 수 있다
  last = now;
  g.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => step(p, dt));
  if (!parts.length) { clear(); return; }
  for (const p of parts) if (p.delay <= 0) draw(p);
  raf = requestAnimationFrame(frame);
}

function step(p, dt) {
  if (p.delay > 0) { p.delay -= dt; return true; }
  p.age += dt;
  const drag = Math.exp(-p.drag * dt);
  p.vx *= drag;
  p.vy = p.vy * drag + p.g * dt;
  p.x += (p.vx + Math.sin(p.age * 3 + p.seed) * p.sway) * dt;
  p.y += p.vy * dt;
  p.rot += p.spin * dt;
  return p.age < p.life && p.y < innerHeight + 80;
}

const base = o => ({ vx: 0, vy: 0, g: 0, drag: 0, rot: rnd(0, 6.3), spin: rnd(-6, 6), sway: 0, seed: rnd(0, 6.3), size: 8, color: pick(PAPER), shape: 'paper', life: 1, age: 0, delay: 0, ...o });

const SHAPES = {
  paper(p) { const w = p.size * Math.cos(p.age * 7 + p.seed); g.fillRect(-w / 2, -p.size * .35, w, p.size * .7); },
  dot(p) { g.beginPath(); g.arc(0, 0, p.size / 2, 0, 7); g.fill(); },
  star(p) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = p.size * (i % 2 ? .3 : .62); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.closePath(); g.fill();
  },
  heart(p) { const s = p.size / 2; g.beginPath(); g.moveTo(0, s); g.bezierCurveTo(-s * 2, -s * .3, -s * .8, -s * 1.5, 0, -s * .5); g.bezierCurveTo(s * .8, -s * 1.5, s * 2, -s * .3, 0, s); g.fill(); },
  petal(p) { g.beginPath(); g.ellipse(0, 0, p.size * .6, p.size * .32 * (.5 + .5 * Math.abs(Math.cos(p.age * 2 + p.seed))), 0, 0, 7); g.fill(); },
  bubble(p) { g.lineWidth = 2; g.strokeStyle = p.color; g.beginPath(); g.arc(0, 0, p.size / 2, 0, 7); g.globalAlpha *= .25; g.fill(); g.globalAlpha *= 4; g.stroke(); g.beginPath(); g.arc(-p.size * .16, -p.size * .16, p.size * .08, 0, 7); g.fillStyle = '#fff'; g.fill(); },
  ring(p) { const t = p.age / p.life; g.lineWidth = 7 * (1 - t); g.strokeStyle = p.color; g.beginPath(); g.arc(0, 0, p.size * (1 - (1 - t) ** 3), 0, 7); g.stroke(); },
  balloon(p) {
    const r = p.size / 2;
    g.strokeStyle = 'rgba(36,48,43,.35)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(0, r * 1.25); g.quadraticCurveTo(Math.sin(p.age * 3) * 8, r * 2, 0, r * 2.8); g.stroke();
    g.beginPath(); g.ellipse(0, 0, r, r * 1.2, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-5, r * 1.38); g.lineTo(5, r * 1.38); g.lineTo(0, r * 1.12); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-r * .35, -r * .45, r * .16, r * .32, .5, 0, 7); g.fill();
  },
};

function draw(p) {
  const left = 1 - p.age / p.life;
  g.save();
  g.globalAlpha = Math.min(1, left * 3);
  g.fillStyle = p.color;
  g.translate(p.x, p.y);
  if (p.shape !== 'balloon' && p.shape !== 'bubble') g.rotate(p.rot);
  SHAPES[p.shape](p);
  g.restore();
}

// 한 점에서 터지는 효과. 맞힐 때마다 모양이 달라진다
const BURSTS = ['paper', 'star', 'heart', 'petal', 'bubble'];
const TINT = { star: ['#f2b32e', '#ffd35c', '#fff0b8'], heart: ['#e2607f', '#f7a3b7'], petal: ['#f7bccb', '#ee9fb5', '#4fc08a'], bubble: ['#4fa5c0', '#8f8ae6', '#54b7d8'] };
export function burst(x, y, { shape = pick(BURSTS), count = 16, power = 1 } = {}) {
  add([
    base({ x, y, shape: 'ring', size: 46 * power, life: .45, color: pick(TINT[shape] || PAPER) }),
    ...Array.from({ length: count }, (_, i) => {
      const a = i / count * 6.28 + rnd(-.2, .2), v = rnd(150, 340) * power;
      return base({ x, y, shape, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, g: shape === 'bubble' ? -60 : 560, drag: 2.2, size: rnd(9, 17), color: pick(TINT[shape] || PAPER), life: rnd(.6, 1) });
    }),
  ]);
}

const many = (n, fn) => Array.from({ length: n }, (_, i) => base(fn(i)));
const sky = () => Math.max(innerHeight, 600);

const PARTY = {
  // 양쪽 아래에서 종이 폭죽
  cannons: () => [0, 1].flatMap(side => many(60, () => {
    const a = rnd(1.05, 1.45), v = rnd(700, 1250) * Math.min(1.15, sky() / 800);
    return { x: side ? innerWidth + 8 : -8, y: innerHeight * .78, vx: Math.cos(a) * v * (side ? -1 : 1), vy: -Math.sin(a) * v, g: 620, drag: 1.1, sway: 40, size: rnd(9, 16), shape: pick(['paper', 'paper', 'star']), life: rnd(2.2, 3.4), delay: side * .18 + rnd(0, .12) };
  })),
  fireworks: () => Array.from({ length: 5 }, (_, k) => {
    const x = innerWidth * rnd(.18, .82), y = innerHeight * rnd(.14, .42), delay = k * .34, color = PAPER[(k * 2 + 1) % 6];
    return [base({ x, y, shape: 'ring', size: 74, life: .6, color, delay }),
      ...many(34, i => { const a = i / 34 * 6.28, v = i % 2 ? 300 : 190; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 130, drag: 1.7, size: i % 2 ? 7 : 12, shape: i % 2 ? 'dot' : 'star', color: i % 3 ? color : '#ffd35c', life: rnd(1, 1.5), delay }; })];
  }).flat(),
  starfall: () => many(70, () => ({ x: rnd(0, innerWidth), y: -20, vy: rnd(160, 330), g: 60, sway: 30, shape: 'star', size: rnd(12, 26), color: pick(TINT.star), life: 4, delay: rnd(0, 1.5) })),
  balloons: () => [...many(14, i => ({ x: innerWidth * (i + .5) / 14, y: innerHeight + 60, vy: -rnd(230, 380), sway: 26, shape: 'balloon', size: rnd(38, 60), color: PAPER[i % 6], life: 5, delay: rnd(0, 1) })), ...PARTY.cannons().filter((_, i) => i % 3 === 0)],
  petals: () => many(70, () => ({ x: rnd(-40, innerWidth), y: -20, vx: 30, vy: rnd(90, 190), sway: 70, spin: rnd(-2, 2), shape: 'petal', size: rnd(12, 20), color: pick(['#f7bccb', '#ee9fb5', '#fbd9e2']), life: 6, delay: rnd(0, 1.4) })),
  bubbles: () => many(44, () => ({ x: rnd(0, innerWidth), y: innerHeight + 20, vy: -rnd(180, 380), sway: 46, shape: 'bubble', size: rnd(14, 42), color: pick(TINT.bubble), life: rnd(2, 3.6), delay: rnd(0, 1.2) })),
  sparkle: () => many(26, () => ({ x: rnd(0, innerWidth), y: innerHeight * rnd(.1, .5), g: 50, shape: 'star', size: rnd(8, 18), color: pick(TINT.star), life: 1, delay: rnd(0, .9) })),
};
export function party(name) { add(PARTY[name]()); }

let lastParty = null;
export function partyFor(stars) {
  lastParty = pickParty(stars, Math.random, lastParty);
  party(lastParty);
}
