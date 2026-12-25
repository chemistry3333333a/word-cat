// 동사 지도의 한 칸: #verb/play?z=구역&k=칸
import { app } from '../../app.js';
import { h, toast, confirmDialog } from '../dom.js';
import { go } from '../router.js';
import { VERB_GAMES, buildVerbMap, findVerbLevel, buildVerbRound, finishVerbLevel, recordVerbs, verbNeed, trio } from '../../core/verb-map.js';
import { VERBS } from '../../core/verb-data.js';
import { applyRound } from '../../core/rewards.js';
import { advanceMissions } from '../../core/missions.js';
import { speak, stopSpeaking, hasEnglishVoice } from '../tts.js';
import { sfx } from '../sfx.js';
import { clear as clearFx } from '../fx.js';
import { sceneBackdrop } from '../scene.js';
import { BOSS_NAMES, gameIconSvg } from '../map-art.js';
import { cheeringSfx, avatarOf } from '../cheers.js';
import { verbScene } from './verbmap.js';

const BACK = '#verbmap';

export function verbPlayScreen(el, params, query = {}) {
  const { state } = app;
  const level = findVerbLevel(buildVerbMap(state), Number(query.z), query.k);
  if (!level || level.status === 'lock') {
    toast('앞의 칸을 먼저 깨면 열려');
    setTimeout(() => go(BACK, { replace: true }), 0);
    return;
  }
  let cleanup = null, finished = false;
  const scene = verbScene(level.zone);
  const round = { ...buildVerbRound(state, level.zone, level.key), bossScene: scene };
  const game = { ...VERB_GAMES[level.game], ...(level.boss ? { name: BOSS_NAMES[scene] } : {}) };
  const holder = h('div', { class: `screen play g-${game.group}` });
  el.append(sceneBackdrop(scene), holder);

  const ctx = {
    speak, stopSpeaking, hasVoice: hasEnglishVoice(), rng: Math.random,
    sfx: cheeringSfx(sfx, holder, { avatar: () => avatarOf(state, 64) }),
    say(text, opts) { if (state.settings.autoSpeak !== false) speak(text, opts); },
    quit: async () => { if (await confirmDialog('그만할까? 이번 판 기록은 저장되지 않아.', { ok: '그만하기', cancel: '계속하기' })) go(BACK, { replace: true }); },
  };
  const done = result => {
    if (finished) return;
    finished = true;
    const win = !!result.bossWin;
    result.bossWin = false; // 주말 보스 보상과 섞이지 않게
    result.apart = true;    // 단어장 기록과 따로
    const today = app.today();
    const outcome = applyRound(state, result, today, app.basicIndex);
    const missions = advanceMissions(state, app.basicIndex, today, { ...result, gameId: level.game }, outcome.stars, { hasVoice: hasEnglishVoice() });
    if (level.game !== 'VC') recordVerbs(state, result.answers);
    const passed = { ...finishVerbLevel(state, level.zone, level.key, { stars: outcome.stars, win }), zoneUp: false, zone: level.zone, boss: level.boss, need: verbNeed(level.key), replay: level.status === 'done' };
    app.save();
    const words = VERBS.map(v => ({ key: v.key, en: trio(v), ko: [v.ko] }))
      .concat(round.pair.verbs.filter(p => !VERBS.some(v => v.en === p.en)).map(p => ({ key: p.en, en: p.en, ko: [p.feel] })));
    app.lastResult = {
      result, outcome, missions, gameId: level.game, game, words, scene, back: BACK, retry: `#verb/play?z=${level.zone}&k=${level.key}`,
      passed, zoneClear: passed.first && level.boss, mapBossWin: level.boss && win,
    };
    go('#result', { replace: true });
  };

  (level.game === 'VC' ? import('../../games/verb-card.js') : import('../../games/verb-quiz.js')).then(mod => {
    if (finished || !holder.isConnected) return;
    const area = h('div', { class: 'game' });
    const ground = h('div', { class: 'play-ground', 'aria-hidden': 'true' }, h('div', { class: `play-cat${scene === 1 ? ' sea' : ''}` }, avatarOf(state, 96)));
    holder.append(h('div', { class: 'game-title' }, h('span', { html: gameIconSvg(game.icon) }), game.name), area, ground);
    new ResizeObserver(() => ground.classList.toggle('tight', ground.clientHeight < 186)).observe(ground);
    cleanup = mod.default.mount(area, round, ctx, done);
  }).catch(err => {
    console.error(err);
    if (finished) return;
    toast('게임을 불러오지 못했어. 다시 해 볼래?');
    go(BACK, { replace: true });
  });

  return () => {
    finished = true;
    stopSpeaking();
    clearFx();
    document.querySelectorAll('.feedback').forEach(x => x.remove());
    cleanup?.();
  };
}
