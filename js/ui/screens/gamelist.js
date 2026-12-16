import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { GAMES, GROUPS, gameAvailability } from '../../core/games.js';
import { listWords } from '../../core/words.js';
import { hasEnglishVoice } from '../tts.js';

export function gameListScreen(el, params, query) {
  const av = gameAvailability(app.state, app.basicIndex, app.today(), { hasVoice: hasEnglishVoice() });
  const only = query.group;
  const listName = app.state.lists[app.state.settings.activeListId]?.name || '기본 단어장';
  const groups = GROUPS.filter(g => !only || g.id === only);
  const card = game => {
    const a = av[game.id];
    return h('button', { class: `btn game-card g-${game.group}${a.ok ? '' : ' dim'}`, disabled: !a.ok, onclick: () => go(`#play/${game.id}`) },
      h('span', { class: 'e' }, game.emoji),
      h('span', { class: 'grow' }, h('div', { class: 't' }, game.name), a.ok ? (a.bonus ? h('div', { class: 'r bonus' }, '🌟 보너스로 더 배우기') : null) : h('div', { class: 'r' }, a.reason)));
  };
  el.append(h('div', { class: 'screen' },
    h('div', { class: 'topbar' }, h('button', { class: 'back', onclick: () => go('#home') }, '←'), h('h2', { class: 'grow' }, only ? `${GROUPS.find(g => g.id === only).emoji} ${GROUPS.find(g => g.id === only).name}` : '모든 게임')),
    h('div', { class: 'muted' }, `공부 중: ${listName} (${listWords(app.state, app.state.settings.activeListId, app.basicIndex).length}단어)`),
    only ? null : h('button', { class: 'btn btn-info', onclick: () => go('#play/random') }, '🎲 전체 랜덤'),
    groups.map(g => [
      h('div', { class: `section-title g-${g.id}` }, h('span', { class: 'sec-chip' }, `${g.emoji} ${g.name}`),
        h('button', { class: 'btn btn-small', onclick: () => go(`#play/group-${g.id}`) }, '🎲 랜덤')),
      h('div', { class: 'game-grid' }, Object.values(GAMES).filter(x => x.group === g.id).map(card)),
    ]),
    only ? null : [h('div', { class: 'section-title g-event' }, h('span', { class: 'sec-chip' }, '🐲 이벤트')), h('div', { class: 'game-grid' }, card(GAMES.I))]));
}
