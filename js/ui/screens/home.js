import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { dayProgress, currentStreak } from '../../core/goals.js';
import { levelFromXp, activeEvents, openChest } from '../../core/rewards.js';
import { GROUPS } from '../../core/games.js';
import { buildMap } from '../../core/map.js';
import { nodeLabel } from '../../core/map-topics.js';
import { sfx } from '../sfx.js';
import { clear as clearFx } from '../fx.js';
import { partyOverlay, chestArtBig, avatarOf } from '../cheers.js';
import { SCENES, sceneSvg, iconSvg, chestSvg, bossSvg, FLAME } from '../map-art.js';
import { backupDue } from '../../core/stats.js';

export function availableStars(state) {
  return state.stats.stars - state.stats.starsSpent;
}

function bubbleText(state, today, prog, ev) {
  if (ev.chestReady) return '보물상자가 도착했어! 눌러 봐 🎁';
  if (ev.bossOpen && !ev.bossBeaten) return '주말 보스가 나타났어! 🐲';
  if (prog.met) return '오늘 목표 끝! 최고야! 🎉';
  const rest = prog.parts.map(p => ({ ...p, left: Math.max(0, p.target - p.done) })).find(p => p.left > 0);
  if (!rest) return '오늘도 힘내자!';
  const unit = rest.label === '시간' ? '분' : rest.label === '판 수' ? '판' : '개';
  return `${rest.label} ${rest.left}${unit} 남았어!`;
}

const GROUP_ICON = { learn: 'book', quiz: 'star', speed: 'bolt', spell: 'pencil', listen: 'ear', build: 'blocks' };

function mapCard(state, map, zone) {
  if (!zone) return null;
  const n = map.nodes[map.current];
  return h('button', { class: 'home-panel home-map', onclick: () => go('#map') },
    h('span', { class: 'home-medal', html: iconSvg(n ? nodeLabel(n, state.settings.activeListId === 'basic').icon : 'trophy') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '단어 지도'), h('small', {}, `${SCENES[zone.index % SCENES.length].name} ${zone.done} / ${zone.nodes.length}칸`)),
      h('span', { class: 'map-seg' }, zone.nodes.map(x => h('i', { class: x.status === 'done' ? 'on' : '' }))),
      h('small', {}, n ? `지금 ${n.no}번 칸 · ${nodeLabel(n, state.settings.activeListId === 'basic').title}` : '모든 칸을 끝냈어!')));
}

export function homeScreen(el) {
  const { state } = app;
  const today = app.today();
  const prog = dayProgress(state, today, app.basicIndex);
  const ev = activeEvents(state, today);
  const lv = levelFromXp(state.stats.xp);
  // 풍경은 지도에서 지금 있는 구역을 따라간다
  const map = buildMap(state, app.basicIndex);
  const zone = map.zones.find(z => z.nodes.some(n => n.id === map.current)) || map.zones.at(-1);
  const scene = (zone?.index || 0) % SCENES.length;

  const notes = [];
  const note = (art, text, onclick) => notes.push(h(onclick ? 'button' : 'div', { class: 'home-panel home-note', onclick }, h('span', { class: 'home-note-art', html: art }), h('b', { class: 'grow' }, text), onclick ? h('span', { class: 'home-go', 'aria-hidden': 'true' }, '›') : null));
  if (ev.chestReady) note(chestSvg('open'), '보물상자 열기', () => {
    const r = openChest(state);
    app.save();
    sfx.play('win');
    partyOverlay({ art: chestArtBig(), title: `별 ${r.stars}개를 얻었어!`, text: '별을 모아 꾸미기 아이템을 사 봐', onClose: () => go('#home') });
  });
  if (ev.bossOpen && !ev.bossBeaten) note(bossSvg(), '주말 오답 보스전이 열렸어!', () => go('#play/I'));
  if (ev.doubleXp) note(`<span class="home-medal">${iconSvg('bolt')}</span>`, '오늘은 경험치 2배!');

  el.append(h('div', { class: 'home-screen', style: { background: SCENES[scene].layers.at(-1) } },
    h('div', { class: 'home-page' },
      h('div', { class: 'home-bg', html: sceneSvg(scene) }),
      h('div', { class: 'home-bar' },
        h('span', { class: 'home-stat' }, h('span', { html: FLAME, 'aria-hidden': 'true' }), `${currentStreak(state, today)}일`),
        h('span', { class: 'home-stat' }, h('span', { class: 'home-star', html: iconSvg('star'), 'aria-hidden': 'true' }), availableStars(state)),
        h('span', { class: 'home-stat grow' }, `Lv.${lv.level}`, h('span', { class: 'home-xp', role: 'img', 'aria-label': `다음 레벨까지 ${lv.need - lv.into} XP` }, h('i', { style: { width: `${Math.min(100, lv.into / lv.need * 100)}%` } }))),
        h('button', { class: `home-gear${backupDue(state, today) ? ' dot-alert' : ''}`, 'aria-label': '관리자', onclick: () => go('#admin/home') }, '⚙️')),
      h('div', { class: 'home-hero' },
        h('div', { class: 'home-say' }, bubbleText(state, today, prog, ev)),
        h('button', { class: `home-cat${scene === 1 ? ' sea' : ''}`, 'aria-label': '내 캐릭터 꾸미기', onclick: () => go('#avatar') }, avatarOf(state, 132))),
      h('div', { class: `home-panel home-goal${prog.met ? ' met' : ''}` },
        h('b', {}, prog.met ? '오늘 목표 달성!' : '오늘의 목표'),
        prog.parts.map(p => h('div', { class: 'home-goal-row' }, h('span', {}, p.label),
          h('span', { class: 'home-track' }, h('i', { style: { width: `${p.target ? Math.min(100, p.done / p.target * 100) : 100}%` } })),
          h('span', { class: 'n' }, `${p.done} / ${p.target}`)))),
      h('button', { class: 'home-start', onclick: () => go('#play/quick') }, '바로 시작'),
      notes,
      mapCard(state, map, zone),
      h('div', { class: 'home-panel home-games' },
        h('div', { class: 'home-grid' }, GROUPS.map(g => h('button', { class: `home-group g-${g.id}`, onclick: () => go(`#games?group=${g.id}`) }, h('span', { class: 'home-medal', html: iconSvg(GROUP_ICON[g.id]) }), g.name))),
        h('button', { class: 'home-all', onclick: () => go('#games') }, '모든 게임 보기')))));
  el.firstChild.style.setProperty('--accent', SCENES[scene].accent);
  return clearFx;
}
