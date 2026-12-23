// 게임 지도 — 주제가 있는 단계를 하나씩 깨며 올라간다
import { app } from '../../app.js';
import { h, toast } from '../dom.js';
import { go } from '../router.js';
import { GAMES, GROUPS } from '../../core/games.js';
import { buildGameMap, findLevel, levelReady, skipLevel, openLevelChest, needStars, themeOf, tierOf, isKingZone, KING_EVERY } from '../../core/game-map.js';
import { levelFromXp } from '../../core/rewards.js';
import { hasEnglishVoice } from '../tts.js';
import { canListen } from '../stt.js';
import { sfx } from '../sfx.js';
import { chestOverlay } from '../cheers.js';
import { clear as clearFx } from '../fx.js';
import { placeCat } from '../map-view.js';
import { SCENES, BOSS_NAMES, KING_NAME, stageScene, zoneSvg } from '../map-art.js';

let lastSeen = null; // 지난번에 본 칸. 나아갔으면 캐릭터가 걸어간다

export function gameMapScreen(el) {
  const { state, basicIndex } = app;
  const opts = { hasVoice: hasEnglishVoice(), hasMic: canListen() };
  let map = buildGameMap(state), zi = map.zone;

  const scroll = h('div', { class: 'map-scroll' });
  const title = h('strong', {}), count = h('span', { class: 'map-count' }), seg = h('div', { class: 'map-seg' });
  const prev = h('button', { class: 'map-nav', 'aria-label': '이전 단계', onclick: () => showZone(zi - 1) }, '‹');
  const next = h('button', { class: 'map-nav', 'aria-label': '다음 단계', onclick: () => showZone(zi + 1) }, '›');
  const sheet = h('div', { class: 'map-sheet' });
  const lv = levelFromXp(state.stats.xp);
  const screen = h('div', { class: 'map-screen' }, scroll,
    h('div', { class: 'map-head' },
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'map-title' }, h('div', { class: 'map-title-row' }, title, count), seg),
      prev, next),
    h('div', { class: 'map-goal' }, h('b', {}, `Lv.${lv.level}`),
      h('span', { class: 'map-goal-part wide' }, h('i', {}, h('u', { style: { width: `${lv.into / lv.need * 100}%` } })), `다음 레벨까지 ${lv.need - lv.into} XP`)),
    sheet);
  el.append(screen);

  const toKing = zone => KING_EVERY - 1 - zone % KING_EVERY; // 왕 보스 단계까지 남은 단계
  const nameOf = l => (l.king ? KING_NAME : l.boss ? BOSS_NAMES[stageScene(l.zone)] : l.special ? '특별 사건' : GAMES[l.key].name);
  const button = (text, fn) => h('button', { class: 'map-go', onclick: fn }, text);
  const small = (text, fn) => h('button', { class: 'map-skip', onclick: fn }, text);
  const info = (big, ...rest) => h('div', { class: 'map-info' }, h('strong', {}, big), rest.map(t => h('small', {}, t)));
  const mark = key => scroll.querySelectorAll('.mp-node').forEach(g => g.classList.toggle('sel', g.dataset.node === key || g.dataset.stop === key));
  const nodeEl = key => scroll.querySelector(`[data-node="${key}"], [data-stop="${key}"]`);
  const center = key => { const t = nodeEl(key).getBoundingClientRect(); scroll.scrollTop += t.top + t.height / 2 - innerHeight * .45; };
  const toHere = () => button('지금 칸으로', () => {
    if (zi !== map.zone) { showZone(map.zone); return; }
    select(map.current.key);
    nodeEl(map.current.key).scrollIntoView({ block: 'center', behavior: 'smooth' });
  });

  function showZone(i, from = -1) {
    if (!map.zones[i]) return;
    zi = i;
    const zone = map.zones[i], sc = SCENES[stageScene(i)];
    screen.style.setProperty('--accent', sc.accent);
    screen.style.background = sc.layers.at(-1);
    scroll.innerHTML = zoneSvg(stageScene(i), zone.slots.map(s => (s.type ? s
      : s.boss ? { ...s, type: 'boss', status: s.status === 'cur' ? 'open' : s.status }
      : { id: s.key, special: s.special, status: s.status, stars: s.stars, ratio: 0, icon: s.key, name: nameOf(s) })));
    const says = { done: '완료', cur: '지금 할 게임', open: '열 수 있음', lock: '잠김' };
    zone.slots.forEach(s => nodeEl(s.key).setAttribute('aria-label', s.type ? `보물상자, ${says[s.status]}` : `${s.no}번 ${nameOf(s)}, ${says[s.status]}${s.status === 'done' ? `, 별 ${s.stars}개` : ''}`));
    title.textContent = `${i + 1}단계 · ${isKingZone(i) ? '👑' : zone.theme.emoji} ${zone.theme.name}`;
    count.textContent = zone.cleared ? '단계 완료!' : `${zone.done} / ${zone.levels.length}`;
    count.classList.toggle('clear', zone.cleared);
    seg.replaceChildren(...zone.levels.map(l => h('i', { class: l.status === 'done' ? 'on' : '' })));
    prev.disabled = i === 0;
    next.disabled = i === map.zones.length - 1;
    const here = i === map.zone ? map.current.key : zone.levels[0].key;
    if (i === map.zone) placeCat(scroll, zone.slots.length, zone.slots.findIndex(s => s.key === here), from);
    select(here);
    center(here);
  }

  function select(key) {
    mark(key);
    const chest = map.zones[zi].slots.find(s => s.type && s.key === key);
    if (chest) {
      const text = { done: '이미 열어 본 상자야', open: '뭐가 나올까? 별, 아이템, XP 티켓…', lock: '앞의 게임을 끝내면 열려' }[chest.status];
      sheet.replaceChildren(info('보물상자', text), chest.status === 'open' ? button('열기', () => openChest(chest)) : toHere());
      return;
    }
    const l = findLevel(map, zi, key), need = needStars(zi);
    const kind = l.king ? '반쯤 이기면 화를 내! 이번엔 영어를 골라야 해' : l.boss ? `자주 틀린 단어로 싸워 · 왕 보스까지 ${toKing(zi)}단계` : l.special ? (key === 'DL' ? '듣기 탐정 · 단서를 듣고 누구인지 찾아라!' : '고양이 탐정 · 단서를 읽고 누구인지 찾아라!') : `${GROUPS.find(g => g.id === GAMES[key].group).name} 게임${themeOf(zi).keys.includes(key) ? ' · 이번 단계의 주제' : ''}`;
    const play = () => go(`#play/level?z=${zi}&g=${key}`);
    if (l.status === 'lock') {
      sheet.replaceChildren(info(nameOf(l), kind, zi > map.zone ? `${map.zone + 1}단계 보스를 이기면 열려` : '앞의 게임을 먼저 깨면 열려'), toHere());
      return;
    }
    const ready = levelReady(key, state, basicIndex, app.today(), opts);
    if (!ready.ok) {
      const acts = [
        ready.learn && button('단어 배우기', () => go('#play/E')),
        l.status === 'cur' && ready.skip && (ready.learn ? small : button)('건너뛰기', () => skip(key, ready)),
        l.status === 'done' && !ready.learn && toHere(),
      ].filter(Boolean);
      sheet.replaceChildren(info(nameOf(l), ready.reason, ready.learn ? '단어를 더 배우면 할 수 있어' : null), h('div', { class: 'map-acts' }, acts));
      return;
    }
    if (l.status === 'done') sheet.replaceChildren(info(nameOf(l), kind, l.stars ? `내 최고 기록 별 ${l.stars}개` : '아직 안 해 본 게임이야. 지금 해 볼 수 있어'), button(l.stars ? '한 번 더' : '게임하기', play));
    else sheet.replaceChildren(info(nameOf(l), kind, l.king ? `이기면 특별한 보물을 받고 ${zi + 2}단계로!` : l.boss ? `이기면 ${zi + 2}단계로 올라가!` : need > 1 ? `별 ${need}개를 받으면 통과!` : '끝까지 하면 통과!'),
      h('div', { class: 'map-acts' }, button(l.boss ? '도전하기' : '시작하기', play), ready.skip ? small('건너뛰기', () => skip(key, ready)) : null));
  }

  function skip(key, ready) {
    const from = map.zones[zi].slots.findIndex(s => s.key === key);
    if (!skipLevel(state, zi, key, ready)) return;
    app.save();
    map = buildGameMap(state);
    showZone(map.zone, from);
    remember();
  }

  function openChest(chest) {
    const r = openLevelChest(state, zi, chest);
    if (!r) return;
    app.save();
    sfx.play('win');
    map = buildGameMap(state);
    const top = scroll.scrollTop;
    showZone(zi);
    scroll.scrollTop = top;
    select(chest.key);
    chestOverlay(r);
  }

  const pick = e => {
    const g = e.target.closest?.('.mp-node');
    if (!g) return;
    if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
    select(g.dataset.stop || g.dataset.node);
  };
  scroll.addEventListener('click', pick);
  scroll.addEventListener('keydown', pick);

  const remember = () => { lastSeen = { zone: map.zone, slot: map.zones[map.zone].slots.findIndex(s => s.key === map.current.key) }; };
  showZone(map.zone, lastSeen?.zone === map.zone ? lastSeen.slot : -1);
  if (lastSeen && lastSeen.zone < map.zone) toast(`${map.zone + 1}단계가 열렸어! 이번 주제는 ${themeOf(map.zone).name}${tierOf(map.zone) > tierOf(map.zone - 1) ? ' · 조금 더 어려워졌어 🔥' : ''}`);
  remember();
  return clearFx;
}
