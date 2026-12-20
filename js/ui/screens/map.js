import { app } from '../../app.js';
import { h, toast } from '../dom.js';
import { go } from '../router.js';
import { drawAvatar } from '../avatar-svg.js';
import { buildMap } from '../../core/map.js';
import { nodeLabel } from '../../core/map-topics.js';
import { SCENES, zoneSvg, catPos, CAT } from '../map-art.js';

// 지난번에 본 현재 칸. 한 칸 나아갔으면 캐릭터가 걸어간다(앱을 켜 둔 동안만 기억)
let lastSeen = null;

export function mapScreen(el) {
  const { state, basicIndex } = app;
  const listId = state.settings.activeListId;
  const map = buildMap(state, basicIndex);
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
  const screen = h('div', { class: 'map-screen' }, scroll,
    h('div', { class: 'map-head' },
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'map-title' }, h('div', { class: 'map-title-row' }, title, count), seg),
      prev, next),
    sheet);
  el.append(screen);

  function placeCat(zone, from) {
    const i = zone.nodes.findIndex(n => n.id === here);
    if (i < 0) return;
    const holder = scroll.querySelector('.mp-cat');
    const ch = state.profile.character;
    const art = drawAvatar(ch, state.avatar.equipped[ch], CAT);
    const bob = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    bob.setAttribute('class', 'mp-bob');
    bob.append(art);
    holder.append(bob);
    const tf = k => { const [x, y] = catPos(k); return `translate(${x}px, ${y}px)`; };
    holder.style.transform = tf(i);
    const j = from === null ? -1 : zone.nodes.findIndex(n => n.id === from);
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
    scroll.innerHTML = zoneSvg(zone.index, zone.nodes.map(n => ({ id: n.id, status: n.status, stars: n.stars, goal: n.goal, ratio: n.learned / n.total, icon: label(n).icon })));
    const says = { done: '완료', cur: '지금 배우는 칸', lock: '잠김' };
    scroll.querySelectorAll('.mp-node').forEach(g => {
      const n = map.nodes[g.dataset.node];
      g.setAttribute('aria-label', `${n.no}번 칸 ${label(n).title}, ${says[n.status]}${n.status === 'done' ? `, 별 ${n.stars}개` : ''}`);
    });
    title.textContent = `${zone.section} · ${sc.name}`;
    count.textContent = `${zone.done} / ${zone.nodes.length}칸`;
    seg.replaceChildren(...zone.nodes.map(n => h('i', { class: n.status === 'done' ? 'on' : '' })));
    prev.disabled = i === 0;
    next.disabled = i === map.zones.length - 1;
    placeCat(zone, from);
    select(i === homeZone ? here : zone.nodes[0].id);
    const target = scroll.querySelector(`[data-node="${selected}"]`).getBoundingClientRect();
    scroll.scrollTop += target.top + target.height / 2 - innerHeight * 0.45;
  }

  function select(id) {
    selected = id;
    const n = map.nodes[id];
    scroll.querySelectorAll('.mp-node').forEach(g => g.classList.toggle('sel', +g.dataset.node === id));
    const play = m => () => go(`#play/node?n=${id}&m=${m}`);
    const btn = (text, fn) => h('button', { class: 'map-go', onclick: fn }, text);
    const info = (big, small) => h('div', { class: 'map-info' }, h('strong', {}, big), h('small', {}, small), h('small', { class: 'map-words' }, n.words.map(w => w.en).join(' · ')));
    if (n.status === 'cur') {
      sheet.replaceChildren(info(label(n).title, `단어 ${n.total}개 중 ${n.learned}개 배웠어`),
        h('div', { class: 'map-acts' }, btn(n.learned ? '이어하기' : '배우기', play('learn')), h('button', { class: 'map-skip', onclick: play('skip') }, '아는 단어 넘기기')));
    } else if (n.status === 'done') {
      sheet.replaceChildren(info(label(n).title, n.stars === 3 ? '별 3개! 완벽해' : `완전히 익힌 단어 ${n.mastered} / ${n.total}`), btn('복습하기', play('review')));
    } else {
      sheet.replaceChildren(info(label(n).title, '앞 칸을 먼저 끝내면 열려'), btn('지금 칸으로', () => (zi === homeZone ? (select(here), scrollToHere()) : showZone(homeZone))));
    }
  }
  const scrollToHere = () => scroll.querySelector(`[data-node="${here}"]`).scrollIntoView({ block: 'center', behavior: 'smooth' });

  const pick = e => {
    const g = e.target.closest?.('.mp-node');
    if (!g) return;
    if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
    select(+g.dataset.node);
  };
  scroll.addEventListener('click', pick);
  scroll.addEventListener('keydown', pick);

  const from = lastSeen && lastSeen.listId === listId && lastSeen.here < here ? lastSeen.here : null;
  showZone(homeZone, from);
  if (from !== null && zoneOf(from) !== homeZone) toast('새로운 구역이 열렸어!');
  lastSeen = { listId, here };
}
