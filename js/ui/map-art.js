// 단어 지도 그림: 종이를 겹친 듯한 풍경 5종 + 길 + 메달 칸. 모두 정적 SVG 문자열(사용자 입력은 들어가지 않는다)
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

const at = (x, y, s, body) => `<g transform="translate(${x},${y}) scale(${s})">${body}</g>`;
const shadow = '<ellipse cy="1" rx="15" ry="4" fill="#12303a" opacity=".2"/>';
const roundTree = (a, b, trunk = '#7c5b43') => `${shadow}<rect x="-2" y="-16" width="4" height="17" rx="2" fill="${trunk}"/><ellipse cy="-30" rx="14" ry="18" fill="${a}"/><path d="M0,-48 a14,18 0 0 1 0,36z" fill="${b}"/>`;
const blossomTree = `${shadow}<path d="M-2.500,1 L-1.500,-18 L-9,-27 M1.500,-16 L9,-26" stroke="#7a5348" stroke-width="3.500" fill="none" stroke-linecap="round"/><g fill="#f7bccb"><circle cx="-11" cy="-30" r="11"/><circle cx="10" cy="-30" r="12"/><circle cy="-40" r="13"/></g><g fill="#ee9fb5"><circle cx="13" cy="-27" r="7"/><circle cx="5" cy="-36" r="7"/><circle cx="-7" cy="-27" r="5"/></g><g fill="#fdeaf0"><circle cx="-12" cy="-35" r="2.500"/><circle cx="-2" cy="-46" r="2.500"/></g>`;
const pine = `${shadow}<rect x="-2" y="-8" width="4" height="9" fill="#6d5244"/><path d="M0,-54 L15,-25 H9 L18,-6 H-18 L-9,-25 H-15z" fill="#454a8c" stroke="#454a8c" stroke-width="3" stroke-linejoin="round"/><path d="M0,-54 L15,-25 H9 L18,-6 H0z" fill="#383d7b"/><path d="M0,-56 L8,-40 L3,-43 L0,-38 L-4,-43 L-8,-40z" fill="#fff"/>`;
const cactus = `${shadow}<g fill="none" stroke-linecap="round"><path d="M0,0 V-42 M0,-14 H-13 V-27 M0,-20 H13 V-34" stroke="#4d8a68" stroke-width="10"/><path d="M2.500,0 V-42" stroke="#3d7556" stroke-width="4"/></g><circle cy="-48" r="4" fill="#f08a7a"/>`;
const tent = `${shadow}<path d="M-30,2 L0,-38 L30,2z" fill="#f7ead0"/><path d="M0,-38 L30,2 H8z" fill="#e2c99b"/><path d="M0,-38 L-9,2 H9z" fill="#8a4a34"/><path d="M0,-38 V-47 L10,-43.500 L0,-40" fill="#d3604a" stroke="#8a4a34" stroke-width="1.500"/>`;
const boat = `<path d="M-22,0 H22 L14,13 H-14z" fill="#b5523f"/><path d="M-22,0 H22 L20,4 H-20z" fill="#d3705a"/><rect x="-1.500" y="-40" width="3" height="40" fill="#7c5b43"/><path d="M3,-38 Q26,-20 22,-5 H3z" fill="#fff"/><path d="M-3,-30 Q-18,-16 -16,-5 H-3z" fill="#f3e3c4"/>`;
const lighthouse = `<ellipse cy="2" rx="40" ry="12" fill="#e9d6a8"/><ellipse cy="-2" rx="29" ry="8" fill="#8fc09a"/><path d="M-9,-4 L-6,-58 H6 L9,-4z" fill="#fff"/><path d="M-8,-20 L-7.200,-34 H7.200 L8,-20z" fill="#d3705a"/><rect x="-8" y="-70" width="16" height="12" rx="2" fill="#ffd875"/><path d="M-10,-70 L0,-80 L10,-70z" fill="#b5523f"/>`;
const rock = `<ellipse cy="3" rx="26" ry="6" fill="#fff" opacity=".5"/><path d="M-20,2 Q-18,-14 -6,-16 Q2,-26 12,-14 Q21,-10 20,2z" fill="#6d8a98"/><path d="M4,-20 Q10,-20 12,-14 Q21,-10 20,2 H6z" fill="#587583"/>`;
const hanok = `<ellipse cy="2" rx="32" ry="5" fill="#3b4a35" opacity=".2"/><rect x="-21" y="-19" width="42" height="20" fill="#fbf4e6"/><path d="M-21,-19 V1 M-7,-19 V1 M7,-19 V1 M21,-19 V1" stroke="#8a5a42" stroke-width="2.500"/><rect x="-5" y="-13" width="10" height="14" fill="#d9b98c"/><path d="M-33,-16 Q-20,-20 -15,-33 H15 Q20,-20 33,-16 Q0,-24 -33,-16z" fill="#4d5a66"/><path d="M-15,-35 H15" stroke="#36414b" stroke-width="4" stroke-linecap="round"/>`;
const cloud = (x, y, s, op = .9) => `<g transform="translate(${x},${y}) scale(${s})" fill="#fff" opacity="${op}"><rect x="-34" y="-8" width="68" height="18" rx="9"/><circle cx="-10" cy="-8" r="13"/><circle cx="10" cy="-6" r="10"/></g>`;

// 꾸밈 자리: [겹 번호, x, y, 크기] — 길과 고양이 자리를 피한다
const SPOTS = [[0, 34, 232, .55], [0, 58, 236, .42], [1, 310, 306, .7], [1, 290, 312, .5], [2, 34, 426, .9], [2, 64, 430, .62], [4, 312, 590, 1], [4, 284, 596, .7], [4, 30, 664, 1.1], [4, 62, 670, .75], [6, 312, 880, 1.2], [5, 316, 756, 1.1]];
const spread = fn => SPOTS.map(([l, x, y, s], i) => [l, at(x, y, s, fn(l, i))]);
const GREEN = [['#8fc096', '#7db087'], ['#6fae80', '#5e9d71'], ['#5ba676', '#4c9567'], ['#4f9a6b', '#40885b'], ['#3c8459', '#2f734b'], ['#2d7049', '#225f3d'], ['#26643f', '#1c5434']];
const starsBg = [[40, 120], [92, 150], [140, 112], [206, 140], [306, 178], [26, 176], [120, 186], [318, 116], [224, 92], [70, 84]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.600 : 2.400}" fill="#fff" opacity="${i % 2 ? .7 : 1}"/>`).join('');

export const BOSS_NAMES = ['숲의 아기 용', '바다의 아기 용', '사막의 아기 용', '벚꽃 아기 용', '설산의 아기 용'];

export const SCENES = [
  { name: '초록 숲', accent: '#2f8f63', cur: ['#4fc08a', '#237a52'], shade: '#0f3d2c', sky: ['#f6e7c8', '#dcebd0'], road: ['#f8ecd2', '#d3b98a'], lock: ['#7fa692', '#62887a'],
    far: `<circle cx="262" cy="146" r="30" fill="#fff6dd"/>${cloud(70, 150, .8)}`, layers: ['#bfdcbc', '#a2cda6', '#84bb8f', '#67a87a', '#4c9267', '#3e8259', '#2f704b'], amp: 17,
    deco: spread(l => roundTree(...GREEN[l])) },
  { name: '잔잔한 바다', accent: '#1f7fa6', cur: ['#54b7d8', '#1c7196'], shade: '#0c3f58', sky: ['#fde3cf', '#d7eef2'], road: ['#fbf1da', '#d9bd86'], lock: ['#6ea3b7', '#4f869c'],
    far: `<circle cx="84" cy="150" r="28" fill="#fff1dc"/>${cloud(232, 140, .8)}${cloud(305, 170, .5, .7)}`, layers: ['#b4dfe6', '#93cfdc', '#70bcd0', '#4fa5c0', '#358cab', '#287d9d', '#1d6986'], amp: 9,
    deco: [[0, at(294, 268, 1, lighthouse)], [2, at(40, 424, .95, boat)], [4, at(308, 584, 1, rock)], [4, at(38, 664, 1, rock)], [5, at(304, 744, 1.1, boat)]] },
  { name: '노을 사막', accent: '#b4532a', cur: ['#ef8f55', '#b4532a'], shade: '#5a2412', sky: ['#f08d6b', '#fbd9a5'], road: ['#fff0d2', '#d9a66c'], lock: ['#b98464', '#99674b'],
    far: `<circle cx="84" cy="168" r="40" fill="#fff0c4"/><path d="M190,260 L206,176 H262 L270,200 H318 L336,270z" fill="#d98a66"/><path d="M262,176 L270,200 H318 L336,270 H276z" fill="#c67755"/>`, layers: ['#f3c893', '#ecb97f', '#e3a66a', '#d79257', '#c87d47', '#b86b3b', '#a55a31'], amp: 20,
    deco: [[0, at(36, 236, .55, cactus)], [1, at(310, 304, .7, cactus)], [2, at(40, 426, .95, tent)], [4, at(312, 592, 1.1, cactus)], [4, at(34, 664, 1.15, cactus)], [4, at(64, 668, .6, cactus)], [5, at(304, 752, 1, tent)]] },
  { name: '벚꽃 마을', accent: '#c2527a', cur: ['#f08fb0', '#b9486f'], shade: '#4a2c3a', sky: ['#cfe3f3', '#fdeef0'], road: ['#fff8ea', '#dcc09c'], lock: ['#93a58a', '#758a6d'],
    far: `${cloud(80, 140, .85)}${cloud(268, 160, .65)}<path d="M-10,260 Q60,150 130,236 Q200,140 350,250 V300 H-10z" fill="#b9cfd6" opacity=".7"/>`, layers: ['#dde9c8', '#cbdfb6', '#b8d3a2', '#a3c58d', '#8db678', '#7aa668', '#67945a'], amp: 16,
    deco: spread((l, i) => (i === 4 || i === 11 || i === 2 ? hanok : blossomTree)).filter((_, i) => i !== 3 && i !== 5) },
  { name: '별밤 설산', accent: '#5b56b8', cur: ['#8f8ae6', '#4d47a6'], shade: '#12143a', sky: ['#22265c', '#5a5a9e'], road: ['#f3f1ff', '#b5b0de'], lock: ['#8283bb', '#65669d'],
    far: `${starsBg}<path d="M262,120 a26,26 0 1 0 24,36 a21,21 0 1 1 -24,-36z" fill="#fff3cf"/><path d="M-10,350 L60,216 L108,282 L176,188 L250,288 L296,234 L350,320 V460 H-10z" fill="#7a7bbb"/><path d="M60,216 L82,246 L68,242 L58,254 L44,244z M176,188 L206,228 L188,222 L176,236 L160,224 L148,228z M296,234 L314,256 L298,254 L284,260 L280,254z" fill="#fff"/>`,
    layers: ['#8d8ec9', '#9a9bd2', '#abadda', '#bcbee3', '#cacceb', '#dadcf3', '#e9eafa'], base: 290, amp: 13,
    deco: spread(() => pine).filter((_, i) => i > 2) },
];

function layer(y, amp, phase, color, H) {
  let d = `M-10,${H + 10} L-10,${y}`;
  for (let x = -10; x <= W + 10; x += 10) d += ` L${x},${(y + Math.sin(x / 62 + phase) * amp + Math.sin(x / 27 + phase * 2) * amp * .18).toFixed(1)}`;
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

// 아기 용 얼굴(가운데 0,0)
function bossArt(status) {
  const [body, dark, belly, horn] = status === 'lock' ? ['#9aa39f', '#7b8581', '#b9c0bc', '#d5d9d6'] : ['#58b368', '#3b8d4d', '#c8ebb6', '#ffe08a'];
  const eyes = status === 'done'
    ? '<path d="M-14,-5 q4,-5 8,0 M6,-5 q4,-5 8,0" fill="none" stroke="#24302b" stroke-width="2.600" stroke-linecap="round"/>'
    : '<circle cx="-10" cy="-6" r="5.500" fill="#fff"/><circle cx="10" cy="-6" r="5.500" fill="#fff"/><circle cx="-9" cy="-5" r="3" fill="#24302b"/><circle cx="9" cy="-5" r="3" fill="#24302b"/><path d="M-17,-14 L-5,-11 M17,-14 L5,-11" stroke="#24302b" stroke-width="2.600" stroke-linecap="round"/>';
  return `<path d="M-13,-20 Q-22,-27 -19,-38 Q-10,-32 -5,-23z M13,-20 Q22,-27 19,-38 Q10,-32 5,-23z" fill="${horn}"/><path d="M-22,-8 L-38,-16 L-33,-4 L-38,4 L-22,6z M22,-8 L38,-16 L33,-4 L38,4 L22,6z" fill="${dark}"/><path d="M0,-27 C18,-27 26,-15 25,0 C24,17 14,25 0,25 C-14,25 -24,17 -25,0 C-26,-15 -18,-27 0,-27z" fill="${body}"/><path d="M-5,-27 L0,-35 L5,-27z" fill="${dark}"/><ellipse cy="11" rx="17" ry="11" fill="${belly}"/><circle cx="-5" cy="6" r="1.800" fill="${dark}"/><circle cx="5" cy="6" r="1.800" fill="${dark}"/><path d="M-9,13 Q0,20 9,13" fill="none" stroke="${dark}" stroke-width="2.200" stroke-linecap="round"/><path d="M4,16 l2,4 2.500,-5z" fill="#fff"/>${eyes}`;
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
  else body = `<circle cx="${x}" cy="${y + 6}" r="37" fill="${sc.shade}" opacity=".28"/><circle cx="${x}" cy="${y}" r="37" fill="${lock ? sc.lock[0] : done ? 'url(#mp-gold)' : '#fff'}"/><circle cx="${x}" cy="${y}" r="32" fill="${lock ? sc.lock[1] : done ? '#fff6dc' : sc.sky[1]}"/><g transform="translate(${x},${y + 2}) scale(.82)">${bossArt(s.status)}</g>${done ? pill(x, y + 30, s.stars) : ''}${s.final ? `<g transform="translate(${x + 14},${y - 46}) scale(1.100)"><circle cx="12" cy="12" r="14" fill="${lock ? sc.lock[1] : '#e09a17'}" stroke="#fff" stroke-width="2"/><g transform="translate(3.500,3.500) scale(.71)" fill="#fff">${ICONS.trophy}</g></g>` : ''}`;
  return `<g class="mp-node mp-stop${open ? ' is-open' : ''}" data-stop="${esc(s.key)}" role="button" tabindex="0"><circle class="mp-focus" cx="${x}" cy="${y}" r="${s.type === 'boss' ? 46 : 38}" fill="transparent"/><g class="mp-hop">${body}</g></g>`;
}

const defs = sc => `<defs>
    <linearGradient id="mp-sky" x2="0" y2="1"><stop stop-color="${sc.sky[0]}"/><stop offset=".35" stop-color="${sc.sky[1]}"/></linearGradient>
    <linearGradient id="mp-gold" x2="1" y2="1"><stop stop-color="#ffe08a"/><stop offset=".5" stop-color="#f2b32e"/><stop offset="1" stop-color="#d98f14"/></linearGradient>
    <linearGradient id="mp-cur" x2="1" y2="1"><stop stop-color="${sc.cur[0]}"/><stop offset="1" stop-color="${sc.cur[1]}"/></linearGradient>
    <filter id="mp-paper" x="-10%" y="-20%" width="120%" height="140%"><feDropShadow dx="0" dy="-4" stdDeviation="6" flood-color="${sc.shade}" flood-opacity=".28"/></filter>
    <filter id="mp-soft" x="-30%" y="-60%" width="160%" height="260%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="${sc.shade}" flood-opacity=".3"/></filter></defs>`;

const mirrored = deco => deco.filter(d => d[0] > 0 && d[0] < 5).map(([l, body]) => [l, body, true]);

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
  const hills = sc.layers.map((c, i) => layer(base + step * i, sc.amp, .4 + i * 1.8, c, H) + deco.filter(d => d[0] === i).map(d => `<g transform="${d[2] ? `translate(${W},${shift(i) + 62}) scale(-1,1)` : `translate(0,${shift(i)})`}">${d[1]}</g>`).join('')).join('');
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
  const hills = sc.layers.map((c, i) => layer(y(i), i < 3 ? sc.amp * .6 : sc.amp, .4 + i * 1.8, c, H)
    + (i < 3 ? sc.deco.filter(d => d[0] === i).map(d => `<g transform="translate(0,${y(i) - (base + step * i)})">${d[1]}</g>`).join('') : '')).join('');
  return `<svg class="scene-svg" viewBox="0 70 ${W} ${H - 70}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${defs(sc)}<rect y="70" width="${W}" height="${H}" fill="url(#mp-sky)"/>${sc.far}${hills}</svg>`;
}
export const chestSvg = status => `<svg viewBox="-32 -38 64 68">${chestArt(status)}</svg>`;
export const bossSvg = () => `<svg viewBox="-42 -42 84 72">${bossArt('open')}</svg>`;
export const iconSvg = name => `<svg viewBox="0 0 24 24" fill="#fff">${ICONS[name]}</svg>`;
export const FLAME = '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="#f0722c" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6 .5 1.500 1 2 2 2.500C10 7 10.500 4.500 12 2z"/><path fill="#ffd35c" d="M12 12c.5 2 2.500 2.500 2.500 5a2.500 2.500 0 0 1-5 0c0-2 1.800-2.800 2.500-5z"/></svg>';

export const GROUP_ICON = { learn: 'book', quiz: 'star', speed: 'bolt', spell: 'pencil', listen: 'ear', build: 'blocks' };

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
  I: ICONS.trophy,
  R: ICONS.blocks,
  S: `<rect x="2.500" y="13.500" width="8.500" height="7" rx="1.800"/><rect x="13" y="13.500" width="8.500" height="7" rx="1.800" opacity=".5"/>${letter('?', 12, 11.5, 12)}`,
};
export const gameIconSvg = id => `<svg viewBox="0 0 24 24" fill="#fff">${GAME_ICONS[id]}</svg>`;
