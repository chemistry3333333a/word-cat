// 동사 지도 — 동사 100개를 열 구역으로 나눠 뜻, 3단 변화, 문장, 비슷한 동사를 차례로 익힌다
import { app } from '../../app.js';
import { h, toast } from '../dom.js';
import { go } from '../router.js';
import { VERB_GAMES, buildVerbMap, findVerbLevel, skipVerbLevel, openVerbChest, verbNeed, sayTrio } from '../../core/verb-map.js';
import { VERB_ZONES } from '../../core/verb-data.js';
import { speak, stopSpeaking, hasEnglishVoice } from '../tts.js';
import { sfx } from '../sfx.js';
import { chestOverlay } from '../cheers.js';
import { clear as clearFx } from '../fx.js';
import { placeCat } from '../map-view.js';
import { SCENES, BOSS_NAMES, zoneSvg } from '../map-art.js';

// 다른 두 지도와 겹치지 않게 벚꽃 마을부터
export const verbScene = zone => (zone + 3) % SCENES.length;

let lastSeen = null; // 지난번에 본 칸. 나아갔으면 캐릭터가 걸어간다

export function verbMapScreen(el) {
  const { state } = app;
  let map = buildVerbMap(state), zi = map.zone;
  const total = map.zones.reduce((n, z) => n + z.levels.length, 0);

  const scroll = h('div', { class: 'map-scroll' });
  const title = h('strong', {}), count = h('span', { class: 'map-count' }), seg = h('div', { class: 'map-seg' });
  const prev = h('button', { class: 'map-nav', 'aria-label': '이전 구역', onclick: () => showZone(zi - 1) }, '‹');
  const next = h('button', { class: 'map-nav', 'aria-label': '다음 구역', onclick: () => showZone(zi + 1) }, '›');
  const sheet = h('div', { class: 'map-sheet' }), all = h('b', {});
  const screen = h('div', { class: 'map-screen' }, scroll,
    h('div', { class: 'map-head' },
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'map-title' }, h('div', { class: 'map-title-row' }, title, count), seg),
      prev, next),
    h('div', { class: 'map-goal' }, all, h('button', { class: 'vb-open', onclick: showTable }, '📖 동사표 보기')),
    sheet);
  el.append(screen);

  const nameOf = l => (l.boss ? BOSS_NAMES[verbScene(l.zone)] : VERB_GAMES[l.game].name);
  const button = (text, fn) => h('button', { class: 'map-go', onclick: fn }, text);
  const small = (text, fn) => h('button', { class: 'map-skip', onclick: fn }, text);
  const info = (big, ...rest) => h('div', { class: 'map-info' }, h('strong', {}, big), rest.filter(Boolean).map(t => h('small', {}, t)));
  const nodeEl = key => scroll.querySelector(`[data-node="${key}"], [data-stop="${key}"]`);
  const center = key => { const t = nodeEl(key).getBoundingClientRect(); scroll.scrollTop += t.top + t.height / 2 - innerHeight * .45; };
  const toHere = () => (map.current ? button('지금 칸으로', () => showZone(map.zone)) : null);
  const listOf = l => (l.half === undefined ? '' : VERB_ZONES[l.zone].verbs.slice(l.half * 5, l.half * 5 + 5).map(v => v.en).join(' · '));

  function showZone(i, from = -1) {
    const zone = map.zones[i];
    if (!zone) return;
    zi = i;
    const sc = SCENES[verbScene(i)];
    screen.style.setProperty('--accent', sc.accent);
    screen.style.background = sc.layers.at(-1);
    scroll.innerHTML = zoneSvg(verbScene(i), zone.slots.map(s => (s.type ? s
      : s.boss ? { ...s, type: 'boss', status: s.status === 'cur' ? 'open' : s.status }
      : { id: s.key, status: s.status, stars: s.stars, ratio: 0, icon: VERB_GAMES[s.game].icon, name: nameOf(s) })));
    const says = { done: '완료', cur: '지금 할 칸', open: '열 수 있음', lock: '잠김' };
    zone.slots.forEach(s => nodeEl(s.key).setAttribute('aria-label', s.type ? `보물상자, ${says[s.status]}` : `${s.no}번 ${nameOf(s)}, ${says[s.status]}${s.status === 'done' ? `, 별 ${s.stars}개` : ''}`));
    title.textContent = `${i + 1}. ${zone.title}`;
    count.textContent = zone.cleared ? '완료!' : `${zone.done} / ${zone.levels.length}`;
    count.classList.toggle('clear', zone.cleared);
    all.textContent = `전체 ${map.zones.reduce((n, z) => n + z.done, 0)} / ${total}칸`;
    seg.replaceChildren(...zone.levels.map(l => h('i', { class: l.status === 'done' ? 'on' : '' })));
    prev.disabled = i === 0;
    next.disabled = i === map.zones.length - 1;
    const here = map.current?.zone === i ? map.current.key : zone.levels[map.finished ? zone.levels.length - 1 : 0].key;
    if (i === map.zone) placeCat(scroll, zone.slots.length, zone.slots.findIndex(s => s.key === here), from);
    select(here);
    center(here);
  }

  function select(key) {
    scroll.querySelectorAll('.mp-node').forEach(g => g.classList.toggle('sel', g.dataset.node === key || g.dataset.stop === key));
    const chest = map.zones[zi].slots.find(s => s.type && s.key === key);
    if (chest) {
      const text = { done: '이미 열어 본 상자야', open: '뭐가 나올까? 별, 아이템, XP 티켓…', lock: '앞의 칸을 끝내면 열려' }[chest.status];
      sheet.replaceChildren(...[info('보물상자', text), chest.status === 'open' ? button('열기', openChest) : toHere()].filter(Boolean));
      return;
    }
    const l = findVerbLevel(map, zi, key);
    const about = l.game === 'VP' ? VERB_ZONES[zi].pair.verbs.map(v => v.en).join(' / ') : listOf(l) || VERB_GAMES[l.game].about;
    const play = () => go(`#verb/play?z=${zi}&k=${key}`);
    const acts = l.status === 'lock' ? toHere()
      : l.status === 'done' ? button(l.stars ? '한 번 더' : '해 보기', play)
      : h('div', { class: 'map-acts' }, button(l.boss ? '도전하기' : '시작하기', play), l.boss ? null : small('건너뛰기', () => skip(key)));
    const last = zi === map.zones.length - 1;
    const goal = l.status === 'lock' ? '앞의 칸을 먼저 깨면 열려'
      : l.status === 'done' ? (l.stars ? `내 최고 기록 별 ${l.stars}개` : '건너뛴 칸이야. 지금 해 볼 수 있어')
      : l.boss ? (last ? '마지막 보스야!' : '이기면 다음 구역이 열려!')
      : verbNeed(key) > 1 ? '별 2개를 받으면 통과!' : '끝까지 보면 통과!';
    sheet.replaceChildren(...[info(nameOf(l), about, goal), acts].filter(Boolean));
  }

  function skip(key) {
    const from = map.zones[zi].slots.findIndex(s => s.key === key);
    if (!skipVerbLevel(state, zi, key)) return;
    app.save();
    map = buildVerbMap(state);
    showZone(map.zone, from);
    remember();
  }

  function openChest() {
    const r = openVerbChest(state, zi);
    if (!r) return;
    app.save();
    sfx.play('win');
    map = buildVerbMap(state);
    const top = scroll.scrollTop;
    showZone(zi);
    scroll.scrollTop = top;
    select('chest');
    chestOverlay(r);
  }

  // 이 구역 동사 열 개의 세 모양을 한눈에
  function showTable() {
    const z = VERB_ZONES[zi], voice = hasEnglishVoice();
    const close = () => { stopSpeaking(); back.remove(); };
    const back = h('div', { class: 'modal-back', onclick: e => { if (e.target === back) close(); } },
      h('div', { class: 'modal vb-table', role: 'dialog', 'aria-label': '동사표' },
        h('h3', {}, `${zi + 1}. ${z.title}`), h('p', {}, z.tip),
        h('div', { class: 'vb-rows' },
          h('div', { class: 'vb-row head' }, ['뜻', '원래 모양', '과거형', '과거분사'].map(t => h('span', {}, t))),
          z.verbs.map(v => h(voice ? 'button' : 'div', { class: 'vb-row', onclick: voice ? () => speak(sayTrio(v)) : null },
            h('span', {}, v.ko), h('b', {}, v.en), h('b', {}, v.past), h('b', {}, v.pp)))),
        voice ? h('small', {}, '줄을 누르면 읽어 줘') : null,
        h('button', { class: 'btn btn-primary', onclick: close }, '닫기')));
    document.body.append(back);
  }

  const pick = e => {
    const g = e.target.closest?.('.mp-node');
    if (!g) return;
    if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
    select(g.dataset.stop || g.dataset.node);
  };
  scroll.addEventListener('click', pick);
  scroll.addEventListener('keydown', pick);

  const remember = () => { lastSeen = { zone: map.zone, slot: map.current ? map.zones[map.zone].slots.findIndex(s => s.key === map.current.key) : -1 }; };
  showZone(map.zone, lastSeen?.zone === map.zone ? lastSeen.slot : -1);
  if (lastSeen && lastSeen.zone < map.zone) toast(`${map.zone + 1}구역이 열렸어!`);
  remember();
  return () => { stopSpeaking(); document.querySelectorAll('.modal-back').forEach(x => x.remove()); clearFx(); };
}
