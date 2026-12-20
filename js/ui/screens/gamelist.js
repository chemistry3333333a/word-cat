import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { GAMES, GROUPS, gameAvailability } from '../../core/games.js';
import { listWords } from '../../core/words.js';
import { hasEnglishVoice } from '../tts.js';
import { canListen } from '../stt.js';
import { avatarOf } from '../cheers.js';
import { currentScene, scenePage } from '../scene.js';
import { iconSvg, gameIconSvg, bossSvg, GROUP_ICON } from '../map-art.js';

export function gameListScreen(el, params, query) {
  const { state, basicIndex } = app;
  const av = gameAvailability(state, basicIndex, app.today(), { hasVoice: hasEnglishVoice(), hasMic: canListen() });
  const only = GROUPS.find(g => g.id === query.group);
  const groups = only ? [only] : GROUPS;
  const listId = state.settings.activeListId;
  const listName = state.lists[listId]?.name || '기본 단어장';
  const { scene } = currentScene();
  const gamesOf = g => Object.values(GAMES).filter(x => x.group === g.id);
  const open = g => gamesOf(g).some(x => av[x.id].ok);
  const anyOpen = groups.some(open);

  const tile = game => {
    const a = av[game.id];
    return h('button', { class: `gl-game${a.ok ? '' : ' locked'}`, disabled: !a.ok, onclick: () => go(`#play/${game.id}`) },
      h('span', { class: 'home-medal', html: a.ok ? gameIconSvg(game.id) : iconSvg('lock') }),
      h('span', { class: 'gl-text' }, h('b', {}, game.name), a.ok ? (a.bonus ? h('small', {}, '보너스로 더 배우기') : null) : h('small', {}, a.reason)));
  };
  const panel = g => h('section', { class: `home-panel gl-panel g-${g.id}` },
    only ? null : h('div', { class: 'gl-head' }, h('span', { class: 'gl-icon', html: iconSvg(GROUP_ICON[g.id]) }), h('h3', { class: 'grow' }, g.name),
      open(g) ? h('button', { class: 'gl-random', 'aria-label': `${g.name} 랜덤`, onclick: () => go(`#play/group-${g.id}`) }, '랜덤') : null),
    h('div', { class: 'gl-grid' }, gamesOf(g).map(tile)));
  const boss = av.I;

  el.append(scenePage(scene, only ? 1000 : 1900,
    h('div', { class: 'home-bar gl-bar' },
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'gl-title' }, h('h2', {}, only ? only.name : '모든 게임'), h('small', {}, `${listName} · ${listWords(state, listId, basicIndex).length}단어`))),
    h('div', { class: 'home-hero' },
      h('div', { class: 'home-say' }, anyOpen ? '어떤 게임 할래?' : '지금은 열린 게임이 없어'),
      h('button', { class: `home-cat${scene === 1 ? ' sea' : ''}`, 'aria-label': '내 캐릭터 꾸미기', onclick: () => go('#avatar') }, avatarOf(state, 132))),
    anyOpen ? h('button', { class: 'home-start', onclick: () => go(only ? `#play/group-${only.id}` : '#play/random') }, '아무거나 하기') : null,
    groups.map(panel),
    only ? null : h('button', { class: `home-panel home-note gl-boss${boss.ok ? '' : ' locked'}`, disabled: !boss.ok, onclick: () => go('#play/I') },
      h('span', { class: 'home-note-art', html: bossSvg() }),
      h('span', { class: 'gl-text grow' }, h('b', {}, GAMES.I.name), h('small', {}, boss.ok ? '이번 주에 틀린 단어로 싸워' : boss.reason)),
      boss.ok ? h('span', { class: 'home-go', 'aria-hidden': 'true' }, '›') : null)));
}
