// 단어 지도 그림: 종이를 겹친 듯한 풍경 위의 길 + 메달 칸. 모두 정적 SVG 문자열(사용자 입력은 들어가지 않는다)
import { SCENES } from './scenery.js';
import { bossArt } from './boss-art.js';
export { bossSvg } from './boss-art.js';
export const KING_NAME = '용들의 왕';
export { SCENES, BOSS_NAMES, stageScene } from './scenery.js';

export const W = 340, MIN_H = 920;

export const ICONS = {
  apple: '<path d="M12 8c-2-2-7-1.5-7 4 0 4.500 3 8.500 5 8.500 1 0 1.200-.6 2-.6s1 .6 2 .6c2 0 5-4 5-8.500 0-5.500-5-6-7-4z"/><path d="M12 7c0-2.500 1.500-4.500 4-4.500 0 2.500-1.500 4.500-4 4.500z"/>',
  carrot: '<path d="M14.500 9.500c2 2 1.500 4-1 5.500L4 20.500l5.500-9.500c1.500-2.500 3-3.500 5-1.500z"/><path d="M14.500 8.500c-.5-2.500.5-4.500 2-5.500.8 1.200.9 2.300.5 3.500 1.200-.4 2.300-.3 3.500.5-1 1.500-3 2.500-5.500 2z"/>',
  cup: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h1.500a2 2 0 0 1 0 4H17" fill="none" stroke="#fff" stroke-width="2"/><path d="M8 5.500V3M12 5.500V3" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  paw: '<ellipse cx="12" cy="16" rx="5" ry="4.200"/><ellipse cx="5.500" cy="11" rx="2" ry="2.700"/><ellipse cx="9.500" cy="6.800" rx="2" ry="2.800"/><ellipse cx="14.500" cy="6.800" rx="2" ry="2.800"/><ellipse cx="18.500" cy="11" rx="2" ry="2.700"/>',
  leaf: '<path d="M20 4C10 4 4 9 4 15c0 1.500.4 2.700 1 3.700C8 13 12 10.500 16 9c-3.500 2.500-7 5.500-9 10.500 1 .4 2 .5 3 .5 7 0 10-7 10-16z"/>',
  people: '<circle cx="8" cy="8" r="3.300"/><circle cx="16.500" cy="9.500" r="2.600"/><path d="M1.800 19c0-4 2.700-6 6.200-6s6.200 2 6.200 6z"/><path d="M15.800 19c0-2.200-.6-3.900-1.700-5.200.7-.3 1.500-.4 2.400-.4 3.200 0 5.700 1.800 5.700 5.600z"/>',
  heart: '<path d="M12 20C5 15 3 12 3 8.800A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 9 1.800C21 12 19 15 12 20z"/>',
  school: '<path d="M12 4 22 9 12 14 2 9z"/><path d="M6 12.500v4c2 2 10 2 12 0v-4l-6 3z"/><path d="M20.500 10v5.500" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/>',
  book: '<path d="M11 6C8.500 4.500 5.500 4.300 3 5v13c2.500-.7 5.500-.5 8 1zM13 6c2.500-1.500 5.500-1.700 8-1v13c-2.500-.7-5.500-.5-8 1z"/>',
  brush: '<path d="M20.500 3.500c-4 1.500-8 5-10 8.500l2.500 2.500c3.500-2 7-6 8.500-10z"/><path d="M9.500 13c-2.500 0-3.500 1.500-3.500 3.500 0 1.200-.8 2-2 2.300 3 1.700 8 .7 8-3.300z"/>',
  number: '<path d="M6.500 6 4 7.500M6.500 6v12M11 8.500C11.500 5 17 5 17 9c0 3-6 5-6 9h6.500" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
  clock: '<circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="2.600"/><path d="M12 7.500V12l3 2" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>',
  sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300 7 7M17 17l1.700 1.700M18.700 5.300 17 7M7 17l-1.700 1.700" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>',
  moon: '<path d="M14 3a9 9 0 1 0 7 13A8 8 0 0 1 14 3z"/>',
  house: '<path d="M12 3.500 2.500 12H5v8h5v-5h4v5h5v-8h2.500z"/>',
  shirt: '<path d="M8 4 2.500 7.500 5 12l2-1v9h10v-9l2 1 2.500-4.500L16 4c-1 2-7 2-8 0z"/>',
  ball: '<circle cx="12" cy="12" r="8.500"/><path d="M12 8.200l3.600 2.600-1.400 4.200H9.800l-1.400-4.200z" fill="#000" opacity=".22"/><path d="M12 8.200V3.800M15.600 10.800l4.200-1.400M14.200 15l2.600 3.500M9.800 15l-2.600 3.500M8.400 10.800 4.200 9.400" stroke="#000" stroke-opacity=".22" stroke-width="1.500"/>',
  car: '<path d="M5.500 10 7.300 5.500h9.400L18.500 10c1.500.3 2.500 1.200 2.500 2.800V17H3v-4.200c0-1.600 1-2.500 2.500-2.800zM8.500 7.500 7.600 10h8.800l-.9-2.500z" fill-rule="evenodd"/><circle cx="7.500" cy="17.500" r="2.300"/><circle cx="16.500" cy="17.500" r="2.300"/>',
  bolt: '<path d="M13.500 2.500 5 13.500h5.500L9.500 21.500 19 10h-6z"/>',
  chat: '<path d="M5 4h14a2.500 2.500 0 0 1 2.500 2.500v7A2.500 2.500 0 0 1 19 16h-7l-5 4.500V16H5a2.500 2.500 0 0 1-2.500-2.500v-7A2.500 2.500 0 0 1 5 4z"/>',
  star: '<path d="m12 2.800 2.800 6 6.500.8-4.800 4.500 1.200 6.500L12 17.400l-5.700 3.200 1.200-6.500L2.700 9.600l6.500-.8z"/>',
  pin: '<path d="M12 2.500a7 7 0 0 1 7 7c0 5-7 12-7 12s-7-7-7-12a7 7 0 0 1 7-7zm0 4.300a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400z" fill-rule="evenodd"/>',
  ear: '<path d="M4 13v-1a8 8 0 0 1 16 0v1" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round"/><rect x="2.800" y="12.500" width="5" height="8" rx="2.400"/><rect x="16.200" y="12.500" width="5" height="8" rx="2.400"/>',
  blocks: '<rect x="2.500" y="13" width="9" height="7" rx="1.800"/><rect x="12.800" y="13" width="8.700" height="7" rx="1.800"/><rect x="7.500" y="4.500" width="9" height="7" rx="1.800"/>',
  pencil: '<path d="M15.500 3.500 20.500 8.500 9 20l-6 1 1-6z"/><path d="m13 6 5 5" stroke="#000" stroke-opacity=".22" stroke-width="1.800"/>',
  search: '<circle cx="10.500" cy="10.500" r="6.500" fill="none" stroke="#fff" stroke-width="2.700"/><path d="m15.500 15.500 5 5" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/>',
  mic: '<rect x="8.500" y="2.500" width="7" height="12" rx="3.500"/><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500v3M8.500 21.500h7" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>',
  lock: '<rect x="5.500" y="10.500" width="13" height="10" rx="2.800"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500" fill="none" stroke="#fff" stroke-width="2.200"/>',
  trophy: '<path d="M7 3.500h10V9a5 5 0 0 1-10 0z"/><path d="M7 5H4c0 3.500 1 5 3.500 5.500M17 5h3c0 3.500-1 5-3.500 5.500" fill="none" stroke="#fff" stroke-width="1.800"/><path d="M11 13.500h2V17h3v3.500H8V17h3z"/>',
};

// 칸 위치(아래 → 위). 양끝은 고양이가 설 자리를 남긴다
const XS = [106, 172, 236, 172];
const GAP = 62, BOTTOM = 168;
export const sceneHeight = count => Math.max(MIN_H, BOTTOM + (count - 1) * GAP + 200);
export const nodePos = (i, H) => [XS[i % 4], H - BOTTOM - i * GAP];
export const CAT = 64;
export function catPos(i, H) {
  const [x, y] = nodePos(i, H);
  if (x === 106) return [0, y - 34];
  if (x === 236) return [W - CAT - 0, y - 34];
  return i % 4 === 1 ? [x + 45, y - 22] : [x - 45 - CAT, y - 22];
}

function layer(y, amp, phase, color, H, puff) {
  let d = `M-10,${H + 10} L-10,${y}`;
  if (puff) for (let x = -10; x <= W + 10; x += 4) d += ` L${x},${(y + amp * .6 - Math.abs(Math.sin(x / 26 + phase)) * amp - Math.sin(x / 60 + phase) * amp * .4).toFixed(1)}`;
  else for (let x = -10; x <= W + 10; x += 10) d += ` L${x},${(y + Math.sin(x / 62 + phase) * amp + Math.sin(x / 27 + phase * 2) * amp * .18).toFixed(1)}`;
  return `<path d="${d} L${W + 10},${H + 10}z" fill="${color}" filter="url(#mp-paper)"/>`;
}

const starShape = (x, y, r, fill) => `<path fill="${fill}" stroke="${fill}" stroke-width="1.500" stroke-linejoin="round" d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join('')}z"/>`;

// n = { id, status, stars, ratio, icon, name? }. name이 있으면(게임 지도) 잠긴 칸도 제 그림과 이름을 보여 준다. 읽어 줄 이름(aria-label)은 화면 쪽에서 붙인다
function medal(n, i, sc, H) {
  const [x, y] = nodePos(i, H), cur = n.status === 'cur', lock = n.status === 'lock';
  const r = cur ? 31 : 26, k = r / 17 * .72;
  const icon = lock && !n.name ? 'lock' : n.icon;
  const glyph = `<g transform="translate(${x - 12 * k},${y - 12 * k}) scale(${k})" fill="#fff"${lock && n.name ? ' opacity=".75"' : ''}>${ICONS[icon] || GAME_ICONS[icon]}</g>`;
  const label = n.name ? `<text class="mp-name" x="${x}" y="${y + (cur ? 56 : n.status === 'done' ? 56 : 43)}" text-anchor="middle" stroke="${sc.shade}">${n.name}</text>` : '';
  let body;
  if (lock) body = `<circle cx="${x}" cy="${y + 4}" r="${r}" fill="${sc.lock[1]}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${sc.lock[0]}"/><circle cx="${x}" cy="${y}" r="${r - 4}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.500"/>${glyph}`;
  else if (cur) {
    const R = r + 7, C = 2 * Math.PI * R;
    body = `<circle class="mp-halo" cx="${x}" cy="${y}" r="${R + 7}" fill="#fff"/><circle cx="${x}" cy="${y + 5}" r="${R + 3}" fill="${sc.shade}" opacity=".22"/><circle cx="${x}" cy="${y}" r="${R + 3}" fill="#fff"/>
      <circle cx="${x}" cy="${y}" r="${R - 1}" fill="none" stroke="#dfe5e6" stroke-width="5"/>${n.ratio ? `<circle cx="${x}" cy="${y}" r="${R - 1}" fill="none" stroke="${sc.accent}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C * n.ratio).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${x} ${y})"/>` : ''}
      <circle cx="${x}" cy="${y}" r="${r - 1}" fill="url(#mp-cur)"/>${glyph}`;
  } else body = `<circle cx="${x}" cy="${y + 8}" r="${r}" fill="${sc.shade}" opacity=".2"/><circle cx="${x}" cy="${y + 5}" r="${r}" fill="#b97a10"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#mp-gold)"/><circle cx="${x}" cy="${y}" r="${r - 4.500}" fill="none" stroke="#fff3c9" stroke-width="1.800" opacity=".9"/>${glyph}${pill(x, y + r - 3, n.stars)}`;
  // 특별 사건: 보라색 메달과 느낌표
  if (n.special && !lock) body = body.replace('url(#mp-cur)', '#7a4fc4').replace('url(#mp-gold)', '#9a72dc').replace('#b97a10', '#5b379c');
  if (n.special && n.status !== 'done') body += `<circle cx="${x + r - 3}" cy="${y - r + 5}" r="9.500" fill="#e5484d" stroke="#fff" stroke-width="2"/><text x="${x + r - 3}" y="${y - r + 10}" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">!</text>`;
  return `<g class="mp-node" data-node="${n.id}" role="button" tabindex="0"><circle class="mp-focus" cx="${x}" cy="${y}" r="${r + 12}" fill="transparent"/>${body}${label}</g>`;
}

const pill = (x, y, stars) => `<rect x="${x - 27}" y="${y}" width="54" height="20" rx="10" fill="#fff" filter="url(#mp-soft)"/>${[0, 1, 2].map(j => starShape(x - 15 + j * 15, y + 10.500, 5.200, j < stars ? '#eda71c' : '#d5d9d6')).join('')}`;

// 보물상자(가운데 0,0). 잠김은 색을 죽이고, 열면 뚜껑이 올라간다
function chestArt(status) {
  const [wood, dark, trim] = status === 'lock' ? ['#a9a59c', '#8b877f', '#c9c6bf'] : ['#b5683a', '#8f4d27', '#f4bd3c'];
  const lid = status === 'done'
    ? `<path d="M-24,-10 L-21,-27 Q0,-36 21,-27 L24,-10z" fill="${dark}"/><path d="M-24,-8 H24 V-2 H-24z" fill="#5d3018"/><circle cx="-9" cy="-9" r="5" fill="#ffe08a"/><circle cx="2" cy="-11" r="6" fill="#f7c948"/><circle cx="12" cy="-8" r="5" fill="#ffe08a"/>`
    : `<path d="M-25,-3 V-9 Q-25,-24 -10,-24 H10 Q25,-24 25,-9 V-3z" fill="${wood}"/><path d="M-14,-23.500 H-8 V-3 H-14z M8,-23.500 H14 V-3 H8z" fill="${trim}"/>`;
  return `<ellipse cy="23" rx="28" ry="5" fill="#12303a" opacity=".25"/>${lid}<rect x="-25" y="-3" width="50" height="25" rx="4" fill="${wood}"/><path d="M-25,-3 H25 V2 H-25z" fill="${dark}"/><path d="M-14,-3 H-8 V22 H-14z M8,-3 H14 V22 H8z" fill="${trim}"/><rect x="-6" y="-5" width="12" height="13" rx="3" fill="${trim}" stroke="${dark}" stroke-width="1.500"/><circle cy="1" r="2" fill="${dark}"/>`;
}

// key에는 불러온 백업의 단어장 id가 들어갈 수 있다
const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

// 특별 칸: 게임 = 네모 카드, 보물상자, 보스. s = { key, type, status, stars, icon, final }
function stopArt(s, i, sc, H) {
  const [x, y] = nodePos(i, H), lock = s.status === 'lock', done = s.status === 'done', open = s.status === 'open';
  let body;
  if (s.type === 'game') {
    const [face, edge] = lock ? sc.lock : done ? ['url(#mp-gold)', '#b97a10'] : ['url(#mp-cur)', sc.shade];
    const k = 1.15, tile = (dy, fill, extra = '') => `<rect x="${x - 24}" y="${y - 24 + dy}" width="48" height="48" rx="15" fill="${fill}" ${extra}/>`;
    body = `${tile(8, sc.shade, 'opacity=".2"')}${tile(4, edge)}${tile(0, face)}<rect x="${x - 20.500}" y="${y - 20.500}" width="41" height="41" rx="12" fill="none" stroke="#fff" stroke-opacity="${lock ? .3 : .75}" stroke-width="1.800"/><g transform="translate(${x - 12 * k},${y - 12 * k}) scale(${k})" fill="#fff" opacity="${lock ? .65 : 1}">${ICONS[s.icon]}</g>${done ? pill(x, y + 21, s.stars) : ''}`;
  } else if (s.type === 'chest') body = `<g transform="translate(${x},${y})">${chestArt(s.status)}</g>`;
  else body = `<circle cx="${x}" cy="${y + 6}" r="37" fill="${sc.shade}" opacity=".28"/><circle cx="${x}" cy="${y}" r="37" fill="${lock ? sc.lock[0] : done ? 'url(#mp-gold)' : '#fff'}"/><circle cx="${x}" cy="${y}" r="32" fill="${lock ? sc.lock[1] : done ? '#fff6dc' : sc.sky[1]}"/><g transform="translate(${x},${y + 2}) scale(.82)">${bossArt(s.status, s.king ? 'king' : SCENES.indexOf(sc))}</g>${done ? pill(x, y + 30, s.stars) : ''}${s.final ? `<g transform="translate(${x + 14},${y - 46}) scale(1.100)"><circle cx="12" cy="12" r="14" fill="${lock ? sc.lock[1] : '#e09a17'}" stroke="#fff" stroke-width="2"/><g transform="translate(3.500,3.500) scale(.71)" fill="#fff">${ICONS.trophy}</g></g>` : ''}`;
  if (s.king) body = `<circle cx="${x}" cy="${y}" r="43" fill="none" stroke="${lock ? sc.lock[1] : '#ffd34d'}" stroke-width="5" stroke-dasharray="3 8" stroke-linecap="round"/>${body}`;
  return `<g class="mp-node mp-stop${open ? ' is-open' : ''}" data-stop="${esc(s.key)}" role="button" tabindex="0"><circle class="mp-focus" cx="${x}" cy="${y}" r="${s.type === 'boss' ? 46 : 38}" fill="transparent"/><g class="mp-hop">${body}</g></g>`;
}

const defs = sc => `<defs>
    <linearGradient id="mp-sky" x2="0" y2="1"><stop stop-color="${sc.sky[0]}"/><stop offset=".35" stop-color="${sc.sky[1]}"/></linearGradient>
    <linearGradient id="mp-gold" x2="1" y2="1"><stop stop-color="#ffe08a"/><stop offset=".5" stop-color="#f2b32e"/><stop offset="1" stop-color="#d98f14"/></linearGradient>
    <linearGradient id="mp-cur" x2="1" y2="1"><stop stop-color="${sc.cur[0]}"/><stop offset="1" stop-color="${sc.cur[1]}"/></linearGradient>
    <filter id="mp-paper" x="-10%" y="-20%" width="120%" height="140%"><feDropShadow dx="0" dy="-4" stdDeviation="6" flood-color="${sc.shade}" flood-opacity=".28"/></filter>
    <filter id="mp-soft" x="-30%" y="-60%" width="160%" height="260%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="${sc.shade}" flood-opacity=".3"/></filter></defs>`;

const FLIP_DOWN = 62; // 뒤집은 장식은 이만큼 아래에 놓는다
const spotOf = body => body.match(/translate\(([\d.]+),([\d.]+)\)/).slice(1).map(Number);
// 뒤집었을 때 같은 겹의 원래 장식과 겹치는 것은 뺀다
export const mirrored = deco => deco.filter(([l, body]) => {
  if (l < 1 || l > 4) return false;
  const [x, y] = spotOf(body);
  return deco.every(d => { const [x1, y1] = spotOf(d[1]); return d[0] !== l || Math.hypot(W - x - x1, y + FLIP_DOWN - y1) > 58; });
}).map(([l, body]) => [l, body, true]);

export function zoneSvg(sceneIndex, slots) {
  const H = sceneHeight(slots.length);
  const sc = SCENES[sceneIndex % SCENES.length];
  const pts = slots.map((_, i) => nodePos(i, H));
  let road = `M40,${H + 20} Q50,${H - 100} ${pts[0]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (y0 + y1) / 2; road += ` C${x0},${m} ${x1},${m} ${x1},${y1}`; }
  const base = sc.base || 216, step = (H - 120 - base) / 6, tall = H > MIN_H + 150;
  // 그림은 기본 높이(920) 기준이라, 길이가 길어지면 겹과 함께 내려 주고 사이를 뒤집은 그림으로 채운다
  const shift = i => i * (step - (800 - base) / 6);
  const deco = tall ? [...sc.deco, ...mirrored(sc.deco)] : sc.deco;
  const hills = sc.layers.map((c, i) => layer(base + step * i, sc.amp, .4 + i * 1.8, c, H, sc.puff) + deco.filter(d => d[0] === i).map(d => `<g transform="${d[2] ? `translate(${W},${shift(i) + FLIP_DOWN}) scale(-1,1)` : `translate(0,${shift(i)})`}">${d[1]}</g>`).join('')).join('');
  return `<svg class="mp-svg" viewBox="0 0 ${W} ${H}">${defs(sc)}
    <rect width="${W}" height="${H}" fill="url(#mp-sky)"/>${sc.far}${hills}
    <path d="${road}" fill="none" stroke="${sc.shade}" stroke-opacity=".22" stroke-width="25" stroke-linecap="round" transform="translate(0,5)"/>
    <path d="${road}" fill="none" stroke="${sc.road[0]}" stroke-width="23" stroke-linecap="round"/><path d="${road}" fill="none" stroke="${sc.road[1]}" stroke-width="2.500" stroke-linecap="round" stroke-dasharray="1 11"/>
    ${slots.map((n, i) => (n.type ? stopArt(n, i, sc, H) : medal(n, i, sc, H))).join('')}<g class="mp-cat"></g></svg>`;
}

// 홈·결과 화면의 풍경: 지도와 같은 그림을 위쪽에 모으고, 아래는 겹겹의 언덕이 이어진다
export function sceneSvg(sceneIndex, H = 1000) {
  const sc = SCENES[sceneIndex % SCENES.length], base = sc.base || 216, step = (800 - base) / 6;
  const top = [226, 252, 282], rest = (H - 420) / 4;
  const y = i => (i < 3 ? top[i] : 420 + (i - 3) * rest);
  const hills = sc.layers.map((c, i) => layer(y(i), i < 3 ? sc.amp * .6 : sc.amp, .4 + i * 1.8, c, H, sc.puff)
    + (i < 3 ? sc.deco.filter(d => d[0] === i).map(d => `<g transform="translate(0,${y(i) - (base + step * i)})">${d[1]}</g>`).join('') : '')).join('');
  return `<svg class="scene-svg" viewBox="0 70 ${W} ${H - 70}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${defs(sc)}<rect y="70" width="${W}" height="${H}" fill="url(#mp-sky)"/>${sc.far}${hills}</svg>`;
}
export const chestSvg = status => `<svg viewBox="-32 -38 64 68">${chestArt(status)}</svg>`;
export const iconSvg = name => `<svg viewBox="0 0 24 24" fill="#fff">${ICONS[name]}</svg>`;
export const FLAME = '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="#f0722c" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6 .5 1.500 1 2 2 2.500C10 7 10.500 4.500 12 2z"/><path fill="#ffd35c" d="M12 12c.5 2 2.500 2.500 2.500 5a2.500 2.500 0 0 1-5 0c0-2 1.800-2.800 2.500-5z"/></svg>';

export const GROUP_ICON = { learn: 'book', quiz: 'star', speed: 'bolt', spell: 'pencil', listen: 'ear', build: 'blocks', speak: 'mic', read: 'search' };

// 게임마다 하나씩 쓰는 흰 그림. 글자는 font-family를 화면과 같게 물려받는다
const line = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const letter = (t, x, y, size) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="900">${t}</text>`;
const hole = 'fill="#000" opacity=".28"';
const GAME_ICONS = {
  E: `<rect x="3" y="6" width="11" height="15" rx="2.500" opacity=".55" transform="rotate(-12 8 13)"/><rect x="9" y="4" width="12" height="16" rx="2.500"/><path d="m15 8.500 1.200 2.500 2.700.3-2 1.900.5 2.700-2.400-1.300-2.400 1.300.5-2.700-2-1.900 2.700-.3z" ${hole}/>`,
  K: `<rect x="7.500" y="4" width="9" height="16" rx="2.300"/>${line('M4.500 9 1.800 12l2.700 3M19.500 9l2.700 3-2.700 3', 2.2)}`,
  A: letter('Aa', 12, 17.5, 15),
  H: `${line('M3 8h18M3 13h3M18 13h3M3 18h12')}<rect x="8" y="10.600" width="8" height="5" rx="1.500"/>`,
  L: `<path d="M5 4h14a2.500 2.500 0 0 1 2.500 2.500v11A2.500 2.500 0 0 1 19 20H5a2.500 2.500 0 0 1-2.500-2.500v-11A2.500 2.500 0 0 1 5 4z"/><path d="m4.500 17.500 5-6 3.500 4 2.500-2.500 4 4.500z" ${hole}/><circle cx="16" cy="8.500" r="1.800" ${hole}/>`,
  N: `${line('M7 10c0-8 10-8 10 0', 2.2)}<path d="M2.500 10h19l-2.300 9a2 2 0 0 1-2 1.500H6.800a2 2 0 0 1-2-1.500z"/><path d="M8 13v4.500M12 13v4.500M16 13v4.500" stroke="#000" stroke-opacity=".28" stroke-width="1.800" stroke-linecap="round"/>`,
  B: line('M10 14a4.300 4.300 0 0 0 6.200.3l3-3a4.300 4.300 0 0 0-6.100-6.100l-1.600 1.600M14 10a4.300 4.300 0 0 0-6.200-.3l-3 3a4.300 4.300 0 0 0 6.100 6.100l1.600-1.600', 2.6),
  D: `<circle cx="7.200" cy="12" r="4.200" fill="none" stroke="#fff" stroke-width="2.600"/>${line('m15 8.500 6 7m0-7-6 7', 2.6)}`,
  J: line('M8 6.500 2.500 12 8 17.500M16 6.500l5.500 5.500-5.500 5.500M3.500 12h17', 2.6),
  G: `<path d="M7 12.500a4 4 0 0 1-.3-8A5.500 5.500 0 0 1 17 5.800a3.400 3.400 0 0 1 .5 6.700z"/>${line('M7.500 16v2M12 16.500V21M16.500 16v2', 2.2)}`,
  C: `<rect x="1.800" y="7" width="9.700" height="10.500" rx="2.300"/><rect x="12.800" y="7" width="9.700" height="10.500" rx="2.300"/><g ${hole}>${letter('a', 6.6, 15.3, 9)}${letter('b', 17.6, 15.6, 9)}</g>`,
  F: `${line('M4 19.500h7M3 15V8M6.500 13V10', 2.2)}<path d="M18.500 4 22 7.500l-9.500 9.500-4.500 1 1-4.500z"/>`,
  M: `<circle cx="10.500" cy="10.500" r="6.500" fill="none" stroke="#fff" stroke-width="2.700"/>${line('m15.500 15.500 5 5', 3.2)}`,
  O: `<path d="M4.500 3.500h15A2.500 2.500 0 0 1 22 6v7.500a2.500 2.500 0 0 1-2.500 2.500H12l-5 4.500V16H4.500A2.500 2.500 0 0 1 2 13.500V6a2.500 2.500 0 0 1 2.500-2.500z"/><path d="M8 8.500v3M12 6.800v6.400M16 8.500v3" stroke="#000" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/>`,
  P: `<path d="M3 9.300h3.500L12 4.500v15l-5.500-4.800H3z"/>${line('M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.200a8.200 8.200 0 0 1 0 11.600', 2.2)}`,
  Q: `<rect x="2.500" y="14" width="8" height="6.500" rx="1.800"/><rect x="12.500" y="14" width="9" height="6.500" rx="1.800"/>${line('M8 6v3M12 3.500v8M16 6v3', 2.3)}`,
  T: `<g transform="translate(-4 0)">${ICONS.mic}</g>${line('M18 7.500a5 5 0 0 1 0 6M20.500 5a9 9 0 0 1 0 11', 2)}`,
  U: `<path d="M4.500 3h15A2.500 2.500 0 0 1 22 5.500V14a2.500 2.500 0 0 1-2.500 2.500H12L7 21v-4.500H4.500A2.500 2.500 0 0 1 2 14V5.500A2.500 2.500 0 0 1 4.500 3z"/><path d="M5.500 11.500h2M10 11.500h4M16.500 11.500h2" stroke="#000" stroke-opacity=".28" stroke-width="2.400" stroke-linecap="round"/>`,
  V: `<rect x="2" y="15" width="7" height="6" rx="1.700"/><rect x="15" y="15" width="7" height="6" rx="1.700" opacity=".55"/><g transform="translate(3 -1) scale(.75)">${ICONS.mic}</g>`,
  W: `<path d="M3.500 2.500h10A2 2 0 0 1 15.500 4.500v5a2 2 0 0 1-2 2H8l-3.500 3v-3h-1a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z"/><path d="M17.500 8.500h3a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-.5v3.500l-4-3.500h-5a2 2 0 0 1-2-2v-1.500h5a3.500 3.500 0 0 0 3.500-3.500z" opacity=".6"/>`,
  X: `<rect x="2" y="5" width="20" height="14" rx="3.500"/><g ${hole}>${letter('can', 12, 15.6, 9.5)}</g>`,
  Y: `<rect x="2" y="14" width="9" height="7" rx="1.800"/><rect x="13" y="14" width="9" height="7" rx="1.800" opacity=".55"/>${letter('will', 12, 11, 9.5)}`,
  QW: `<circle cx="12" cy="12" r="10"/><g ${hole}>${letter('Wh', 12, 16, 10)}</g>`,
  BW: `<rect x="2" y="14" width="9" height="7" rx="1.800"/><rect x="13" y="14" width="9" height="7" rx="1.800" opacity=".55"/>${letter('Wh?', 12, 11, 9.5)}`,
  QP: `<rect x="3" y="9" width="12" height="12" rx="2" opacity=".55"/><circle cx="16.500" cy="7.500" r="5"/><g ${hole}>${letter('in', 16.5, 10.6, 8)}</g>`,
  BP: `<rect x="2" y="14" width="9" height="7" rx="1.800"/><rect x="13" y="14" width="9" height="7" rx="1.800" opacity=".55"/>${letter('on', 12, 11, 10)}`,
  QT: `<circle cx="12" cy="12" r="10"/><path d="M12 6.500V12l3.800 2.300" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`,
  BT: `<rect x="2" y="14" width="9" height="7" rx="1.800"/><rect x="13" y="14" width="9" height="7" rx="1.800" opacity=".55"/>${letter('-ed', 12, 11, 10)}`,
  QC: `<circle cx="12" cy="12" r="10"/><g ${hole}>${letter('&gt;', 12, 16.5, 13)}</g>`,
  BC: `<rect x="2" y="14" width="9" height="7" rx="1.800"/><rect x="13" y="14" width="9" height="7" rx="1.800" opacity=".55"/>${letter('-er', 12, 11, 10)}`,
  QG: `<circle cx="12" cy="12" r="10"/><g ${hole}>${letter('to', 12, 15.8, 10)}</g>`,
  BG: `<rect x="2" y="14" width="9" height="7" rx="1.800"/><rect x="13" y="14" width="9" height="7" rx="1.800" opacity=".55"/>${letter('-ing', 12, 11, 9)}`,
  QJ: `<circle cx="12" cy="12" r="10"/><g ${hole}>${letter('&amp;', 12, 16, 12)}</g>`,
  BJ: `<rect x="2" y="14" width="9" height="7" rx="1.800"/><rect x="13" y="14" width="9" height="7" rx="1.800" opacity=".55"/>${letter('and', 12, 11, 9.5)}`,
  DT: `<circle cx="10.500" cy="10.500" r="7" fill="none" stroke="#fff" stroke-width="2.400"/>${line('m16 16 5 5', 3.2)}<circle cx="10.500" cy="9" r="2.200"/><path d="M6.800 14.300c.4-4 7-4 7.400 0z"/>`,
  DL: `<path d="M4 14v-2a8 8 0 0 1 16 0v2" fill="none" stroke="#fff" stroke-width="2.400"/><rect x="2.500" y="13" width="5" height="8" rx="2.200"/><rect x="16.500" y="13" width="5" height="8" rx="2.200"/><circle cx="11.500" cy="13" r="2.600" fill="none" stroke="#fff" stroke-width="1.700"/>${line('m13.400 15 2 2', 1.9)}`,
  RP: `<circle cx="6.500" cy="7" r="3"/><path d="M1.500 19c0-7 10-7 10 0z"/><path d="M13.500 3h7a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-4l-3 2.800V12a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>`,
  RS: `<path d="M4 15a8 8 0 0 1 16 0z"/><rect x="2" y="16.500" width="20" height="3" rx="1.500"/><circle cx="12" cy="5.500" r="1.700"/>`,
  RL: `<path d="M3 16a6.500 6.500 0 0 1 13 0z"/><rect x="1.500" y="17.500" width="16" height="2.600" rx="1.300"/><circle cx="9.500" cy="8" r="1.500"/>${line('M16.500 5.500a5 5 0 0 1 2 4M19 3a8.500 8.500 0 0 1 3 6.500', 1.9)}`,
  I: ICONS.trophy,
  Z: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2" opacity=".55"/><rect x="3" y="13" width="8" height="8" rx="2" opacity=".55"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  XB: ICONS.trophy, WB: ICONS.trophy, PB: ICONS.trophy, TB: ICONS.trophy, CB: ICONS.trophy, GB: ICONS.trophy, JB: ICONS.trophy,
  R: ICONS.blocks,
  S: `<rect x="2.500" y="13.500" width="8.500" height="7" rx="1.800"/><rect x="13" y="13.500" width="8.500" height="7" rx="1.800" opacity=".5"/>${letter('?', 12, 11.5, 12)}`,
};
export const gameIconSvg = id => `<svg viewBox="0 0 24 24" fill="#fff">${GAME_ICONS[id]}</svg>`;
