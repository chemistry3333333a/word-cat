import { app } from '../../app.js';
import { h, toast } from '../dom.js';
import { go } from '../router.js';
import { drawAvatar } from '../avatar-svg.js';
import { buildMap } from '../../core/map.js';
import { nodeLabel } from '../../core/map-topics.js';
import { findStop, stopGroup, openMapChest } from '../../core/map-stops.js';
import { dayProgress, currentStreak } from '../../core/goals.js';
import { hasEnglishVoice } from '../tts.js';
import { sfx } from '../sfx.js';
import { SCENES, zoneSvg, catPos, sceneHeight, CAT } from '../map-art.js';

const STOP_GAME = {
  listen: ['듣기 게임', 'ear'], build: ['문장 만들기', 'blocks'], speed: ['스피드 게임', 'bolt'], spell: ['철자 게임', 'pencil'], quiz: ['퀴즈', 'star'],
};
const BOSS_NAMES = ['숲의 아기 용', '바다의 아기 용', '사막의 아기 용', '벚꽃 아기 용', '설산의 아기 용'];
const FLAME = '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="#f0722c" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6 .5 1.500 1 2 2 2.500C10 7 10.500 4.500 12 2z"/><path fill="#ffd35c" d="M12 12c.5 2 2.500 2.500 2.500 5a2.500 2.500 0 0 1-5 0c0-2 1.800-2.800 2.500-5z"/></svg>';

// 지난번에 본 현재 칸. 한 칸 나아갔으면 캐릭터가 걸어간다(앱을 켜 둔 동안만 기억)
let lastSeen = null;

export function mapScreen(el) {
  const { state, basicIndex } = app;
  const listId = state.settings.activeListId;
  const hasVoice = hasEnglishVoice();
  let map = buildMap(state, basicIndex);
  if (!map.nodes.length) {
    toast('단어장이 비어 있어. 단어를 먼저 넣어 줘!');
    setTimeout(() => go('#home', { replace: true }), 0);
    return;
  }
  const label = n => nodeLabel(n, listId === 'basic');
  const here = map.current >= 0 ? map.current : map.nodes.length - 1; // 다 끝냈으면 마지막 칸
  const zoneOf = id => map.zones.findIndex(z => z.nodes.some(n => n.id === id));
  const homeZone = zoneOf(here);
  let zi = homeZone, selected = here;

  const scroll = h('div', { class: 'map-scroll' });
  const title = h('strong', {}), count = h('span', { class: 'map-count' }), seg = h('div', { class: 'map-seg' });
  const prev = h('button', { class: 'map-nav', 'aria-label': '이전 구역', onclick: () => showZone(zi - 1) }, '‹');
  const next = h('button', { class: 'map-nav', 'aria-label': '다음 구역', onclick: () => showZone(zi + 1) }, '›');
  const sheet = h('div', { class: 'map-sheet' });
  const today = app.today(), goal = dayProgress(state, today, basicIndex);
  const goalRow = h('div', { class: 'map-goal' },
    h('span', { html: FLAME, 'aria-hidden': 'true' }), h('b', {}, `${currentStreak(state, today)}일 연속`),
    goal.met ? h('span', { class: 'map-goal-met' }, '오늘 목표 달성!') : goal.parts.map(p => h('span', { class: 'map-goal-part' }, p.label,
      h('i', {}, h('u', { style: { width: `${p.target ? Math.min(100, p.done / p.target * 100) : 100}%` } })), `${p.done}/${p.target}`)));
  const screen = h('div', { class: 'map-screen' }, scroll,
    h('div', { class: 'map-head' },
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'map-title' }, h('div', { class: 'map-title-row' }, title, count), seg),
      prev, next),
    goalRow, sheet);
  el.append(screen);

  function placeCat(zone, from) {
    const H = sceneHeight(zone.slots.length), slotOf = id => zone.slots.findIndex(n => !n.type && n.id === id);
    const i = slotOf(here);
    if (i < 0) return;
    const holder = scroll.querySelector('.mp-cat');
    const ch = state.profile.character;
    const art = drawAvatar(ch, state.avatar.equipped[ch], CAT);
    const bob = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    bob.setAttribute('class', 'mp-bob');
    bob.append(art);
    holder.append(bob);
    const tf = k => { const [x, y] = catPos(k, H); return `translate(${x}px, ${y}px)`; };
    holder.style.transform = tf(i);
    const j = from === null ? -1 : slotOf(from);
    if (j >= 0 && j < i && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      holder.animate([{ transform: tf(j) }, { transform: tf(i) }], { duration: 1100, delay: 350, fill: 'backwards', easing: 'ease-in-out' });
    }
  }

  function showZone(i, from = null) {
    if (i < 0 || i >= map.zones.length) return;
    zi = i;
    const zone = map.zones[i], sc = SCENES[zone.index % SCENES.length];
    screen.style.setProperty('--accent', sc.accent);
    screen.style.background = sc.layers.at(-1);
    scroll.innerHTML = zoneSvg(zone.index, zone.slots.map(n => (n.type
      ? { ...n, icon: n.type === 'game' ? STOP_GAME[stopGroup(n, { hasVoice }) || n.group][1] : '' }
      : { id: n.id, status: n.status, stars: n.stars, ratio: n.learned / n.total, icon: label(n).icon })));
    const says = { done: '완료', cur: '지금 배우는 칸', lock: '잠김' };
    scroll.querySelectorAll('[data-stop]').forEach(g => {
      const s = findStop(map, g.dataset.stop);
      g.setAttribute('aria-label', `${stopTitle(s, zone)}, ${{ done: '완료', open: '할 수 있음', lock: '잠김' }[s.status]}`);
    });
    scroll.querySelectorAll('[data-node]').forEach(g => {
      const n = map.nodes[g.dataset.node];
      g.setAttribute('aria-label', `${n.no}번 칸 ${label(n).title}, ${says[n.status]}${n.status === 'done' ? `, 별 ${n.stars}개` : ''}`);
    });
    title.textContent = `${zone.section} · ${sc.name}`;
    count.textContent = zone.cleared ? '구역 완료!' : `${zone.done} / ${zone.nodes.length}칸`;
    count.classList.toggle('clear', zone.cleared);
    seg.replaceChildren(...zone.nodes.map(n => h('i', { class: n.status === 'done' ? 'on' : '' })));
    prev.disabled = i === 0;
    next.disabled = i === map.zones.length - 1;
    placeCat(zone, from);
    select(i === homeZone ? here : zone.nodes[0].id);
    const target = scroll.querySelector(`[data-node="${selected}"]`).getBoundingClientRect();
    scroll.scrollTop += target.top + target.height / 2 - innerHeight * 0.45;
  }

  const stopTitle = (s, zone) => (s.type === 'chest' ? '보물상자' : s.type === 'boss' ? BOSS_NAMES[zone.index % BOSS_NAMES.length] : STOP_GAME[stopGroup(s, { hasVoice }) || s.group][0]);
  const button = (text, fn) => h('button', { class: 'map-go', onclick: fn }, text);
  const toHere = () => button('지금 칸으로', () => (zi === homeZone ? (select(here), scrollToHere()) : showZone(homeZone)));

  function selectStop(key) {
    const s = findStop(map, key), zone = map.zones[zi];
    scroll.querySelectorAll('.mp-node').forEach(g => g.classList.toggle('sel', g.dataset.stop === key));
    const info = (...small) => h('div', { class: 'map-info' }, h('strong', {}, stopTitle(s, zone)), small.map(t => h('small', {}, t)));
    const play = () => go(`#play/stop?k=${encodeURIComponent(key)}`);
    const starText = `내 최고 기록 별 ${s.stars}개`;
    if (s.status === 'lock') sheet.replaceChildren(info(s.type === 'boss' ? '이 구역의 단어 칸을 모두 끝내면 나타나' : '앞의 단어 칸을 끝내면 열려'), toHere());
    else if (s.type === 'chest') {
      sheet.replaceChildren(info(s.status === 'done' ? '이미 열어 본 상자야' : '별이나 꾸미기 아이템이 들어 있어!'), s.status === 'done' ? toHere() : button('열기', () => openChest(s)));
    } else if (s.type === 'boss') {
      sheet.replaceChildren(info(...(s.status === 'done' ? ['물리쳤어!', starText] : ['이 구역에서 자주 틀린 단어로 싸워', '이기면 구역 완료!'])), button(s.status === 'done' ? '다시 도전' : '도전하기', play));
    } else {
      sheet.replaceChildren(info(...(s.status === 'done' ? [starText] : ['앞에서 배운 단어로 하는 게임', '안 해도 다음 칸으로 갈 수 있어'])), button(s.status === 'done' ? '한 번 더' : '게임하기', play));
    }
  }

  function openChest(s) {
    const r = openMapChest(state, s);
    if (!r) return;
    app.save();
    sfx.play('win');
    map = buildMap(state, basicIndex);
    const top = scroll.scrollTop;
    showZone(zi);
    scroll.scrollTop = top;
    selectStop(s.key);
    const ov = h('div', { class: 'overlay-full', onclick: () => ov.remove() },
      h('div', { style: { fontSize: '96px' } }, r.item ? r.item.icon : '⭐'),
      h('h2', {}, r.item ? `${r.item.name} 아이템을 얻었어!` : `별 ${r.stars}개를 얻었어!`),
      h('p', { class: 'muted' }, r.item ? '내 캐릭터에서 입어 볼 수 있어' : '별을 모아 꾸미기 아이템을 사 봐'),
      h('button', { class: 'btn btn-primary btn-big' }, '좋아!'));
    document.body.append(ov);
  }

  function select(id) {
    selected = id;
    const n = map.nodes[id];
    scroll.querySelectorAll('.mp-node').forEach(g => g.classList.toggle('sel', g.dataset.node === String(id)));
    const play = m => () => go(`#play/node?n=${id}&m=${m}`);
    const info = (big, small) => h('div', { class: 'map-info' }, h('strong', {}, big), h('small', {}, small), h('small', { class: 'map-words' }, n.words.map(w => w.en).join(' · ')));
    if (n.status === 'cur') {
      sheet.replaceChildren(info(label(n).title, `단어 ${n.total}개 중 ${n.learned}개 배웠어`),
        h('div', { class: 'map-acts' }, button(n.learned ? '이어하기' : '배우기', play('learn')), h('button', { class: 'map-skip', onclick: play('skip') }, '아는 단어 넘기기')));
    } else if (n.status === 'done') {
      sheet.replaceChildren(info(label(n).title, n.stars === 3 ? '별 3개! 완벽해' : `완전히 익힌 단어 ${n.mastered} / ${n.total}`), button('복습하기', play('review')));
    } else {
      sheet.replaceChildren(info(label(n).title, '앞 칸을 먼저 끝내면 열려'), toHere());
    }
  }
  const scrollToHere = () => scroll.querySelector(`[data-node="${here}"]`).scrollIntoView({ block: 'center', behavior: 'smooth' });

  const pick = e => {
    const g = e.target.closest?.('.mp-node');
    if (!g) return;
    if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
    if (g.dataset.stop) selectStop(g.dataset.stop);
    else select(+g.dataset.node);
  };
  scroll.addEventListener('click', pick);
  scroll.addEventListener('keydown', pick);

  const from = lastSeen && lastSeen.listId === listId && lastSeen.here < here ? lastSeen.here : null;
  showZone(homeZone, from);
  if (from !== null && zoneOf(from) !== homeZone) toast('새로운 구역이 열렸어!');
  lastSeen = { listId, here };
}
