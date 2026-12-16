import { app } from '../../app.js';
import { h, toast, confirmDialog } from '../dom.js';
import { go } from '../router.js';
import { GAMES, gameAvailability, buildRound, pickGame, quickStartGame } from '../../core/games.js';
import { applyRound } from '../../core/rewards.js';
import { GAME_MODULES } from '../../games/index.js';
import { speak, stopSpeaking, hasEnglishVoice } from '../tts.js';
import { sfx } from '../sfx.js';

function resolveGame(id) {
  const { state, basicIndex } = app;
  const today = app.today();
  const opts = { hasVoice: hasEnglishVoice() };
  if (id === 'quick') return quickStartGame(state, basicIndex, today, Math.random, opts);
  const av = gameAvailability(state, basicIndex, today, opts);
  if (id === 'random') return pickGame({ mode: 'random' }, av);
  if (id.startsWith('group-')) return pickGame({ mode: 'group', group: id.slice(6) }, av);
  return av[id]?.ok ? id : null;
}

export function playScreen(el, params) {
  let cleanup = null, finished = false;
  const routeId = params.id;
  const gameId = resolveGame(routeId);
  if (!gameId || !GAMES[gameId]) {
    toast(routeId === 'quick' ? '지금 할 수 있는 게임이 없어. 단어장을 확인해 줘!' : '지금은 이 게임을 할 수 없어');
    setTimeout(() => go('#home', { replace: true }), 0);
    return;
  }
  const round = buildRound(gameId, app.state, app.basicIndex, app.today());
  const holder = h('div', { class: `screen play g-${GAMES[gameId].group}` });
  el.append(holder);

  const ctx = {
    speak, stopSpeaking, sfx, hasVoice: hasEnglishVoice(), rng: Math.random,
    // 자동 읽기: 영어가 화면에 나오거나 맞혔을 때 (관리자 설정에서 끌 수 있음)
    say(text, opts) { if (app.state.settings.autoSpeak !== false) speak(text, opts); },
    quit: async () => { if (await confirmDialog('그만할까? 이번 판 기록은 저장되지 않아.', { ok: '그만하기', cancel: '계속하기' })) go('#home', { replace: true }); },
  };
  const done = result => {
    if (finished) return;
    finished = true;
    const today = app.today();
    const outcome = applyRound(app.state, result, today, app.basicIndex);
    app.save();
    app.lastResult = { result, outcome, gameId, words: round.words };
    app.lastPlay = routeId;
    go('#result', { replace: true });
  };

  GAME_MODULES[gameId]().then(mod => {
    if (finished || !holder.isConnected) return;
    holder.append(h('div', { class: 'game-title' }, `${GAMES[gameId].emoji} ${GAMES[gameId].name}`));
    const area = h('div', { class: 'game' });
    holder.append(area);
    cleanup = mod.default.mount(area, round, ctx, done);
  }).catch(err => {
    console.error(err);
    if (finished) return;
    toast('게임을 불러오지 못했어. 다시 해 볼래?');
    go('#home', { replace: true });
  });

  return () => {
    finished = true;
    stopSpeaking();
    document.querySelectorAll('.feedback').forEach(x => x.remove());
    if (typeof cleanup === 'function') cleanup();
  };
}
