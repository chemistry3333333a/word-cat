import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { dayProgress, currentStreak } from '../../core/goals.js';
import { levelFromXp, activeEvents, openChest } from '../../core/rewards.js';
import { GAMES, GROUPS } from '../../core/games.js';
import { buildGameMap } from '../../core/game-map.js';
import { buildVerbMap, VERB_GAMES } from '../../core/verb-map.js';
import { nodeLabel } from '../../core/map-topics.js';
import { sfx } from '../sfx.js';
import { clear as clearFx } from '../fx.js';
import { partyOverlay, chestArtBig, avatarOf } from '../cheers.js';
import { currentScene, scenePage } from '../scene.js';
import { SCENES, iconSvg, gameIconSvg, chestSvg, bossSvg, FLAME, GROUP_ICON } from '../map-art.js';
import { backupDue } from '../../core/stats.js';
import { grammarSummary } from './grammar.js';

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

function mapCard(state, map, zone) {
  if (!zone) return null;
  const n = map.nodes[map.current];
  return h('button', { class: 'home-panel home-map', onclick: () => go('#map') },
    h('span', { class: 'home-medal', html: iconSvg(n ? nodeLabel(n, state.settings.activeListId === 'basic').icon : 'trophy') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '단어 지도'), h('small', {}, `${SCENES[zone.no % SCENES.length].name} ${zone.done} / ${zone.nodes.length}칸`)),
      h('span', { class: 'map-seg' }, zone.nodes.map(x => h('i', { class: x.status === 'done' ? 'on' : '' }))),
      h('small', {}, n ? `지금 ${n.no}번 칸 · ${nodeLabel(n, state.settings.activeListId === 'basic').title}` : '모든 칸을 끝냈어!')));
}

function gameMapCard(state) {
  const map = buildGameMap(state), zone = map.zones[map.zone], g = GAMES[map.current.key];
  return h('button', { class: 'home-panel home-map', onclick: () => go('#gamemap') },
    h('span', { class: `home-medal g-${g.group}`, html: gameIconSvg(g.id) }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '게임 지도'), h('small', {}, `${map.zone + 1}단계 ${zone.done} / ${zone.levels.length}`)),
      h('span', { class: 'map-seg' }, zone.levels.map(x => h('i', { class: x.status === 'done' ? 'on' : '' }))),
      h('small', {}, `지금 할 게임 · ${map.current.boss ? '보스전' : g.name}`)));
}

function verbMapCard(state) {
  const map = buildVerbMap(state), zone = map.zones[map.zone], g = VERB_GAMES[map.current?.game];
  return h('button', { class: 'home-panel home-map g-build', onclick: () => go('#verbmap') },
    h('span', { class: 'home-medal', html: g ? gameIconSvg(g.icon) : iconSvg('trophy') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '동사 지도'), h('small', {}, `${map.zone + 1}구역 ${zone.done} / ${zone.levels.length}칸`)),
      h('span', { class: 'map-seg' }, zone.levels.map(x => h('i', { class: x.status === 'done' ? 'on' : '' }))),
      h('small', {}, g ? `지금 할 공부 · ${g.name}` : '동사 100개를 모두 익혔어!')));
}

function grammarMapCard(state) {
  const sum = grammarSummary(state);
  return h('button', { class: 'home-panel home-map g-quiz', onclick: () => go('#grammar') },
    h('span', { class: 'home-medal', html: gameIconSvg('X') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '문법 지도'), h('small', {}, `별 ${sum.stars} / ${sum.max}`)),
      h('span', { class: 'map-seg' }, sum.sets.map(g => h('i', { class: g.topics.some(t => t.stars) ? 'on' : '', style: { flex: g.topics.length } }))),
      h('small', {}, sum.next ? `다음에 볼 뜻 · ${sum.next.label} ${sum.next.words[0]}` : '문법 별을 모두 모았어!')));
}

export function homeScreen(el) {
  const { state } = app;
  const today = app.today();
  const prog = dayProgress(state, today, app.basicIndex);
  const ev = activeEvents(state, today);
  const lv = levelFromXp(state.stats.xp);
  const { map, zone, scene } = currentScene();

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

  el.append(scenePage(scene, 1000,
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
    gameMapCard(state),
    verbMapCard(state),
    grammarMapCard(state),
    h('div', { class: 'home-panel home-games' },
      h('div', { class: 'home-grid' }, GROUPS.map(g => h('button', { class: `home-group g-${g.id}`, onclick: () => go(`#games?group=${g.id}`) }, h('span', { class: 'home-medal', html: iconSvg(GROUP_ICON[g.id]) }), g.name))),
      h('button', { class: 'home-all', onclick: () => go('#games') }, '모든 게임 보기'))));
  return clearFx;
}
