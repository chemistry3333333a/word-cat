// 풍경마다 다른 아기 용 얼굴(가운데 0,0). SCENES와 같은 순서.
// body/dark/belly = 몸·그늘·주둥이 색, back = 머리 뒤(뿔·귀), front = 머리 위 장식
const flip = art => `${art}<g transform="scale(-1,1)">${art}</g>`; // 왼쪽에 그린 것을 양쪽에
const horn = c => `<path d="M-13,-20 Q-22,-27 -19,-38 Q-10,-32 -5,-23z" fill="${c}"/>`;
const wing = c => `<path d="M-22,-8 L-38,-16 L-33,-4 L-38,4 L-22,6z" fill="${c}"/>`;
const crest = c => `<path d="M-5,-26 L0,-35 L5,-26z" fill="${c}"/>`;
const flower = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-5" rx="4" ry="5.500" fill="#fff" stroke="#f3a0ba" stroke-width="1" transform="rotate(${a})"/>`).join('')}<circle r="3" fill="#f5b83d"/></g>`;

const BOSSES = [
  // 숲: 새싹이 돋은 초록 용, 나뭇잎 귀
  { body: '#58b368', dark: '#3b8d4d', belly: '#c8ebb6',
    back: flip(horn('#ffe08a') + '<path d="M-21,0 Q-30,-18 -42,-13 Q-41,5 -21,5z" fill="#7ccb6a"/><path d="M-22,2 Q-31,-6 -39,-10" fill="none" stroke="#3b8d4d" stroke-width="1.800"/>'),
    front: '<path d="M0,-26 V-36" stroke="#3b8d4d" stroke-width="3" stroke-linecap="round"/><path d="M0,-35 Q-3,-46 -14,-45 Q-12,-35 0,-35z M0,-35 Q3,-48 15,-48 Q13,-36 0,-35z" fill="#8fd672"/>' },
  // 바다: 파도 볏과 지느러미 귀
  { body: '#4aa8d8', dark: '#2876a8', belly: '#d8f1fa',
    back: flip('<path d="M-20,-12 Q-34,-26 -42,-16 Q-36,-11 -41,-3 Q-35,0 -38,9 Q-29,10 -20,6z" fill="#7fd0ea"/><path d="M-22,-6 L-37,-14 M-22,-1 L-36,-2 M-22,3 L-34,7" stroke="#2876a8" stroke-width="1.800" stroke-linecap="round"/>'),
    front: '<path d="M-17,-22 Q-19,-42 1,-44 Q15,-44 14,-32 Q9,-38 3,-34 Q-1,-30 6,-25 Q-6,-22 -17,-22z" fill="#2876a8"/><path d="M-12,-25 Q-12,-38 2,-40" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' },
  // 사막: 목도리도마뱀 같은 부채 갈기와 선인장 꽃
  { body: '#e9a04b', dark: '#b4602a', belly: '#fbe6b9',
    back: '<path d="M0,-40 L10,-31 L22,-35 L26,-23 L39,-20 L35,-8 L43,2 L33,9 L34,20 L20,18 H-20 L-34,20 L-33,9 L-43,2 L-35,-8 L-39,-20 L-26,-23 L-22,-35 L-10,-31z" fill="#d9603f"/><path d="M0,-34 L0,0 M20,-30 L4,-4 M-20,-30 L-4,-4 M36,-18 L8,-2 M-36,-18 L-8,-2 M38,3 H8 M-38,3 H-8" stroke="#f4b35c" stroke-width="2.500" stroke-linecap="round"/>',
    front: '<path d="M-14,-23 L-10,-30 L-6,-25 L0,-33 L6,-25 L10,-30 L14,-23z" fill="#b4602a"/><circle cx="-17" cy="4" r="1.800" fill="#b4602a"/><circle cx="17" cy="4" r="1.800" fill="#b4602a"/><circle cx="-20" cy="0" r="1.300" fill="#b4602a"/><circle cx="20" cy="0" r="1.300" fill="#b4602a"/>' },
  // 벚꽃: 분홍 용, 꽃 화관과 발그레한 볼
  { body: '#f49db8', dark: '#c9587f', belly: '#fff0f3', kind: true,
    back: flip('<path d="M-12,-20 Q-28,-24 -28,-40 M-22,-30 Q-31,-30 -35,-36" fill="none" stroke="#8a5a48" stroke-width="4" stroke-linecap="round"/>' + wing('#e57f9f')),
    front: `${flower(-17, -19, 1)}${flower(17, -19, 1)}${flower(-6, -27, 1.1)}${flower(8, -27, 1)}<circle cx="-19" cy="4" r="4" fill="#ee6f94" opacity=".6"/><circle cx="19" cy="4" r="4" fill="#ee6f94" opacity=".6"/>` },
  // 설산: 얼음 뿔과 털모자
  { body: '#a9c4f2', dark: '#5d74bd', belly: '#ffffff',
    back: flip('<path d="M-17,-14 L-36,-36 L-30,-12 L-42,-8 L-31,0 L-37,10 L-20,8z" fill="#d9f2ff"/><path d="M-19,-10 L-36,-36 L-28,-8z" fill="#8fd0ee"/>'),
    front: '<path d="M-21,-18 Q-20,-42 0,-42 Q20,-42 21,-18z" fill="#d94f5c"/><path d="M-19,-27 H19 M-15,-34 H15" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/><rect x="-25" y="-23" width="50" height="9" rx="4.500" fill="#fff"/><circle cy="-43" r="6" fill="#fff"/>' },
  // 단풍: 사슴뿔과 단풍잎
  { body: '#d2713a', dark: '#8c3f20', belly: '#fbe0b4',
    back: flip('<path d="M-11,-20 Q-16,-30 -27,-45 M-17,-30 Q-27,-29 -36,-35 M-22,-38 Q-21,-43 -17,-47" fill="none" stroke="#7a4b2c" stroke-width="4.500" stroke-linecap="round"/><path d="M-21,-10 Q-36,-18 -41,-6 Q-34,6 -21,4z" fill="#b5562b"/><path d="M-23,-5 Q-32,-10 -36,-5 Q-31,1 -23,1z" fill="#f2b48a"/>'),
    front: '<path d="M0,-21 L-3,-27 L-11,-25 L-8,-31 L-14,-36 L-6,-36 L-5,-43 L0,-38 L5,-43 L6,-36 L14,-36 L8,-31 L11,-25 L3,-27z" fill="#f2b13a" stroke="#d98f1f" stroke-width="1" stroke-linejoin="round"/>' },
  // 바닷속: 불빛을 단 아귀, 큰 이빨
  { body: '#6d5fc7', dark: '#3f3590', belly: '#c9c2f5', fangs: true,
    back: flip('<path d="M-20,-10 Q-38,-22 -43,-12 Q-34,-6 -42,4 Q-33,8 -20,6z" fill="#ff8fa3"/><path d="M-22,-5 L-38,-12 M-22,1 L-37,3" stroke="#d4566a" stroke-width="1.800" stroke-linecap="round"/>'),
    front: '<path d="M0,-26 Q-2,-44 16,-43" fill="none" stroke="#3f3590" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="-40" r="10" fill="#fff3a8" opacity=".45"/><circle cx="20" cy="-40" r="5.500" fill="#ffe66b"/><circle cx="-16" cy="-17" r="2" fill="#ff8fa3"/><circle cx="-10" cy="-21" r="1.500" fill="#ff8fa3"/><circle cx="15" cy="-18" r="2" fill="#ff8fa3"/>' },
  // 과자: 지팡이 사탕 뿔, 녹아내린 크림과 체리
  { body: '#8fdcc4', dark: '#3f9a83', belly: '#fff4d9',
    back: flip('<path d="M-14,-18 V-33 a6,6 0 0 0 -12,0" fill="none" stroke="#fff" stroke-width="6.500" stroke-linecap="round"/><path d="M-14,-18 V-33 a6,6 0 0 0 -12,0" fill="none" stroke="#e2445c" stroke-width="6.500" stroke-dasharray="4 5"/><circle cx="-31" cy="-2" r="10" fill="#f7a3c0"/><path d="M-31,-2 m0,-6 a6,6 0 1 1 -6,6 a3.500,3.500 0 0 1 7,0" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>'),
    front: '<path d="M-22,-13 Q-20,-30 0,-30 Q20,-30 22,-13 Q18,-8 15,-14 Q11,-20 8,-15 Q4,-9 0,-15 Q-4,-21 -8,-15 Q-12,-10 -15,-15 Q-19,-9 -22,-13z" fill="#ff9fc0"/><path d="M-9,-25 l3,2 M3,-26 l3,-1 M12,-22 l1,3 M-15,-20 l2,-2" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cy="-35" r="6" fill="#e2445c"/><path d="M0,-40 Q1,-46 7,-47" fill="none" stroke="#5f8a3c" stroke-width="2" stroke-linecap="round"/><circle cx="-2" cy="-37" r="1.600" fill="#fff"/>', browY: 4 },
  // 우주: 눈이 셋, 더듬이와 유리 헬멧
  { body: '#b06be0', dark: '#6f35a3', belly: '#ecd7fb', third: true,
    back: '<path d="M-9,-22 Q-14,-34 -20,-38 M9,-22 Q14,-34 20,-38" fill="none" stroke="#6f35a3" stroke-width="3" stroke-linecap="round"/><circle cx="-21" cy="-40" r="5" fill="#7ff0c8"/><circle cx="21" cy="-40" r="5" fill="#7ff0c8"/>' + flip('<rect x="-36" y="-9" width="12" height="18" rx="5" fill="#ffb65c"/>'),
    front: '', over: '<circle cy="-1" r="32" fill="#bfeaff" opacity=".22"/><circle cy="-1" r="32" fill="none" stroke="#eafaff" stroke-width="2.500"/><path d="M-25,-11 Q-21,-23 -10,-27" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".9"/>' },
  // 구름: 뭉게 갈기와 왕관
  { body: '#f4f8ff', dark: '#7f9fce', belly: '#ffe3ea',
    back: `<g fill="#bcd5f5">${[[-27, -14, 11], [-32, 2, 11], [-24, 15, 10], [27, -14, 11], [32, 2, 11], [24, 15, 10], [-14, -24, 11], [14, -24, 11], [0, -28, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`,
    front: '<path d="M-14,-23 L-17,-41 L-8,-33 L0,-46 L8,-33 L17,-41 L14,-23 Q0,-28 -14,-23z" fill="#f7c53f" stroke="#d99a1c" stroke-width="1.200" stroke-linejoin="round"/><circle cy="-31" r="3" fill="#e2445c"/><circle cx="-10" cy="-29" r="2" fill="#4aa8d8"/><circle cx="10" cy="-29" r="2" fill="#4aa8d8"/>' },
];
// 왕 보스: 10단계마다 나오는 붉은 용. 큰 황금 뿔, 갈기, 왕관
const KING = { body: '#c93a4b', dark: '#7d1c33', belly: '#ffe2a8', fangs: true,
  back: flip('<path d="M-13,-18 Q-30,-24 -30,-46 Q-14,-40 -5,-24z" fill="#f4bd3c" stroke="#b97a10" stroke-width="1.200"/><path d="M-21,-12 L-43,-24 L-36,-9 L-44,0 L-34,5 L-39,17 L-19,13z" fill="#7d1c33"/><path d="M-22,-8 L-37,-17 L-31,-5 L-37,1 L-22,6z" fill="#f0803c"/>'),
  front: '<path d="M-16,-22 L-20,-42 L-9,-33 L0,-48 L9,-33 L20,-42 L16,-22 Q0,-28 -16,-22z" fill="#ffd34d" stroke="#b97a10" stroke-width="1.400" stroke-linejoin="round"/><circle cy="-32" r="3.600" fill="#4aa8d8"/><circle cx="-11" cy="-29" r="2.200" fill="#e2445c"/><circle cx="11" cy="-29" r="2.200" fill="#e2445c"/>' };
export const BOSS_COUNT = BOSSES.length;

const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#24302b" stroke-opacity=".18"/><circle cx="${x - Math.sign(x)}" cy="${y + 1}" r="${r * .55}" fill="#24302b"/><circle cx="${x - Math.sign(x) + 1}" cy="${y - .5}" r="${r * .2}" fill="#fff"/>`;
const INK = 'fill="none" stroke="#24302b" stroke-width="2.600" stroke-linecap="round"';

// status: lock(회색) | open | done(눈 감고 웃음)
export function bossArt(status, scene = 0) {
  const b = scene === 'king' ? KING : BOSSES[scene % BOSSES.length], up = b.browY || 0;
  const eyes = status === 'done'
    ? `<path d="M-15,${-4 + up} q4.500,-5 9,0 M6,${-4 + up} q4.500,-5 9,0" ${INK}/>${b.third ? `<path d="M-3.500,-15 q3.500,-4 7,0" ${INK}/>` : ''}`
    : `${eye(-10, -5 + up, 5.500)}${eye(10, -5 + up, 5.500)}${b.third ? eye(0, -15, 4.500) : `<path d="${b.kind ? 'M-16,-13 L-6,-12 M16,-13 L6,-12' : `M-17,${-13 + up} L-5,${-10 + up} M17,${-13 + up} L5,${-10 + up}`}" ${INK}/>`}`;
  const teeth = b.fangs ? '<path d="M-9,14 l2.500,-6 2.500,7z M4,15 l2.500,-7 2.500,6z" fill="#fff"/>' : '<path d="M4,16 l2,4 2.500,-5z" fill="#fff"/>';
  const art = `${b.back}<path d="M0,-27 C18,-27 26,-15 25,0 C24,17 14,25 0,25 C-14,25 -24,17 -25,0 C-26,-15 -18,-27 0,-27z" fill="${b.body}"/>${b.front ? '' : crest(b.dark)}<ellipse cy="11" rx="17" ry="11" fill="${b.belly}"/><circle cx="-5" cy="6" r="1.800" fill="${b.dark}"/><circle cx="5" cy="6" r="1.800" fill="${b.dark}"/><path d="M-9,13 Q0,20 9,13" fill="none" stroke="${b.dark}" stroke-width="2.200" stroke-linecap="round"/>${teeth}${b.front}${eyes}${b.over || ''}`;
  return status === 'lock' ? `<g style="filter:grayscale(1) brightness(.92)" opacity=".75">${art}</g>` : art;
}
export const bossSvg = (scene = 0) => `<svg viewBox="-45 -50 90 83">${bossArt('open', scene)}</svg>`;
