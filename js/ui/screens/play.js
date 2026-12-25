import { app } from '../../app.js';
import { h, toast, confirmDialog } from '../dom.js';
import { go } from '../router.js';
import { GAMES, gameAvailability, buildRound, pickGame, quickStartGame, reviewFirst, reviewGame, recordApart } from '../../core/games.js';
import { dueLines } from '../../core/scenes.js';
import { recordGrammarBoss, grammarNotesRound } from '../../core/grammar-sets.js';
import { buildMap, pickNodeGame, buildNodeRound } from '../../core/map.js';
import { findStop, pickStopGame, buildStopRound, finishStop } from '../../core/map-stops.js';
import { buildGameMap, findLevel, levelReady, buildLevelRound, finishLevel, needStars, kingNo } from '../../core/game-map.js';
import { grantKing } from '../../core/avatar.js';
import { detectiveRank } from '../../core/detective.js';
import { restaurantRank } from '../../core/restaurant.js';
import { applyRound } from '../../core/rewards.js';
import { cardsIn, newCards } from '../../core/dex.js';
import { advanceMissions } from '../../core/missions.js';
import { GAME_MODULES } from '../../games/index.js';
import { speak, stopSpeaking, hasEnglishVoice } from '../tts.js';
import { canListen, listenOnce } from '../stt.js';
import { sfx } from '../sfx.js';
import { clear as clearFx } from '../fx.js';
import { stopReadAloud } from '../read-aloud.js';
import { currentScene, sceneBackdrop } from '../scene.js';
import { SCENES, BOSS_NAMES, KING_NAME, stageScene, gameIconSvg } from '../map-art.js';
import { cheeringSfx, avatarOf } from '../cheers.js';

// 카드가 화면을 크게 쓰는 게임은 풍경 위에 바로, 나머지는 흰 종이 위에 놓는다
const LOOSE = ['E', 'K', 'J', 'D', 'G', 'N', 'B'];

function resolveGame(id) {
  const { state, basicIndex } = app;
  const today = app.today();
  const opts = { hasVoice: hasEnglishVoice(), hasMic: canListen() };
  if (id === 'quick') return quickStartGame(state, basicIndex, today, Math.random, opts);
  if (id === 'due') return reviewGame(state, basicIndex, today, Math.random, opts);
  const av = gameAvailability(state, basicIndex, today, opts);
  if (id === 'random') return pickGame({ mode: 'random' }, av);
  if (id.startsWith('group-')) return pickGame({ mode: 'group', group: id.slice(6) }, av);
  return av[id]?.ok ? id : null;
}

export function playScreen(el, params, query = {}) {
  let cleanup = null, finished = false;
  const routeId = params.id;
  // 지도에서 온 판: #play/node?n=칸번호&m=learn|skip|review → 그 칸 단어로만 한다
  //              #play/stop?k=칸키 → 게임 칸·구역 보스
  const fromMap = routeId === 'node' || routeId === 'stop';
  const map = fromMap ? buildMap(app.state, app.basicIndex) : null;
  const node = routeId === 'node' ? map.nodes[Number(query.n)] : null;
  const stop = routeId === 'stop' ? findStop(map, query.k) : null;
  // 게임 지도: #play/level?z=단계&g=게임
  const level = routeId === 'level' ? findLevel(buildGameMap(app.state), Number(query.z), query.g) : null;
  // 문법 지도에서 시작한 판(?from=grammar)은 문법 지도로 돌아간다
  const back = query.from === 'dex' ? '#dex' : fromMap ? '#map' : routeId === 'level' ? '#gamemap' : query.from === 'grammar' ? '#grammar' : query.from === 'notes' ? '#notes' : '#home';
  const gameId = routeId === 'level'
    ? (level && level.status !== 'lock' && levelReady(level.key, app.state, app.basicIndex, app.today(), { hasVoice: hasEnglishVoice(), hasMic: canListen() }).ok ? level.key : null)
    : routeId === 'stop' ? pickStopGame(stop, app.state, { hasVoice: hasEnglishVoice() }) : fromMap ? pickNodeGame(node, app.state, query.m, { hasVoice: hasEnglishVoice() }) : resolveGame(routeId);
  if (!gameId || !GAMES[gameId]) {
    toast(routeId === 'quick' ? '지금 할 수 있는 게임이 없어. 단어장을 확인해 줘!' : '지금은 이 게임을 할 수 없어');
    setTimeout(() => go(back, { replace: true }), 0);
    return;
  }
  const round = level
    ? buildLevelRound(gameId, level.zone, app.state, app.basicIndex, app.today())
    : stop
    ? buildStopRound(gameId, stop, app.state, app.basicIndex, app.today())
    : fromMap
    ? buildNodeRound(gameId, node, app.state, app.basicIndex, app.today())
    : buildRound(gameId, app.state, app.basicIndex, app.today(), Math.random, { freshFirst: routeId === 'quick' && !reviewFirst(app.state, app.basicIndex, app.today()) });
  // 오답 노트에서 '틀린 문장 다시 풀기': 그 묶음에서 틀린 문장만
  if (query.notes) {
    round.words = grammarNotesRound(gameId, app.state, GAMES[gameId].roundSize, Math.random) || [];
    if (!round.words.length) { toast('다시 풀 문장이 없어!'); setTimeout(() => go(back, { replace: true }), 0); return; }
  }
  // 회화 역할극 '다시 말하기'(#play/RP?again=1): 상황을 고르지 않고 오늘 다시 말할 대사만
  if (query.again && gameId === 'RP') {
    round.words = dueLines(app.state, app.today());
    round.again = true;
    if (!round.words.length) { toast('오늘 다시 말할 대사가 없어. 잘하고 있어!'); setTimeout(() => go(back, { replace: true }), 0); return; }
  }
  const loose = LOOSE.includes(gameId);
  // 지도에서 왔으면 그 구역의 풍경과 보스로
  const zone = map?.zones.find(z => (stop ? z.stops.includes(stop) : z.nodes.includes(node)));
  const scene = level ? stageScene(level.zone) : zone ? zone.no % SCENES.length : currentScene().scene;
  const mapBoss = level?.boss || stop?.type === 'boss';
  if (GAMES[gameId].group === 'gboss') round.bossScene = scene;
  if (mapBoss) round.bossScene = level?.king ? 'king' : scene;
  const holder = h('div', { class: `screen play g-${GAMES[gameId].group}${loose ? ' loose' : ''}` });
  el.append(sceneBackdrop(scene), holder);

  if (['DT', 'DL'].includes(gameId)) round.rank = detectiveRank(app.state).name;
  if (['RS', 'RL'].includes(gameId)) round.rank = restaurantRank(app.state).name;
  const ctx = {
    speak, stopSpeaking, hasVoice: hasEnglishVoice(), rng: Math.random,
    avatar: () => avatarOf(app.state, 40),
    sfx: cheeringSfx(sfx, holder, { fast: GAMES[gameId].group === 'speed', avatar: () => avatarOf(app.state, 64) }),
    // 자동 읽기: 영어가 화면에 나오거나 맞혔을 때 (관리자 설정에서 끌 수 있음)
    say(text, opts) { if (app.state.settings.autoSpeak !== false) speak(text, opts); },
    listen: listenOnce,
    // 한 문제도 풀지 않고 끝났을 때: 기록 없이 돌아간다
    leave(msg) { toast(msg); go(back, { replace: true }); },
    quit: async () => { if (await confirmDialog('그만할까? 이번 판 기록은 저장되지 않아.', { ok: '그만하기', cancel: '계속하기' })) go(back, { replace: true }); },
  };
  const done = result => {
    if (finished) return;
    finished = true;
    const today = app.today();
    // 구역 보스는 주말 보스와 별개라 주간 보상에 섞이지 않게 떼어 둔다
    const win = !!result.bossWin;
    if (stop || level) result.bossWin = false;
    // 상황 말하기·조동사는 단어장 기록과 따로
    if (GAMES[gameId].apart) { result.apart = true; recordApart(app.state, gameId, result.answers, today); }
    if (result.gbossWin) recordGrammarBoss(app.state, gameId);
    result.feverHits = ctx.sfx.feverHits();
    const keys = result.apart ? [] : result.answers.map(a => a.key), before = cardsIn(app.state, keys);
    const outcome = applyRound(app.state, result, today, app.basicIndex);
    const missions = advanceMissions(app.state, app.basicIndex, today, result, outcome.stars, { hasVoice: hasEnglishVoice() });
    const cards = newCards(app.state, app.basicIndex, keys, before);
    const firstClear = stop ? finishStop(app.state, stop, { stars: outcome.stars, win }) : false;
    const passed = level ? { ...finishLevel(app.state, level.zone, level.key, { stars: outcome.stars, win }), zone: level.zone, boss: level.boss, need: needStars(level.zone), replay: level.status === 'done' } : null;
    if (level?.king && win) passed.king = grantKing(app.state, kingNo(level.zone), passed.first);
    app.save();
    app.lastResult = { result, outcome, cards, missions, gameId, words: round.words, scene, back: back === '#home' ? null : back, passed, zoneClear: firstClear && stop.type === 'boss', mapBossWin: ((stop?.type === 'boss' || !!level) && win) || !!result.gbossWin };
    if (back === '#home') app.lastPlay = routeId;
    go('#result', { replace: true });
  };

  GAME_MODULES[gameId]().then(mod => {
    if (finished || !holder.isConnected) return;
    holder.append(h('div', { class: 'game-title' }, h('span', { html: gameIconSvg(gameId) }), level?.king ? KING_NAME : mapBoss ? BOSS_NAMES[scene] : GAMES[gameId].name));
    const area = h('div', { class: 'game' });
    holder.append(area);
    // 남는 자리에서 캐릭터가 응원한다(자리가 없으면 숨는다)
    if (!loose) {
      const ground = h('div', { class: 'play-ground', 'aria-hidden': 'true' }, h('div', { class: `play-cat${scene === 1 ? ' sea' : ''}` }, avatarOf(app.state, 96)));
      holder.append(ground);
      new ResizeObserver(() => ground.classList.toggle('tight', ground.clientHeight < 186)).observe(ground);
    }
    cleanup = mod.default.mount(area, round, ctx, done);
  }).catch(err => {
    console.error(err);
    if (finished) return;
    toast('게임을 불러오지 못했어. 다시 해 볼래?');
    go(back, { replace: true });
  });

  return () => {
    finished = true;
    stopSpeaking();
    stopReadAloud();
    clearFx();
    document.querySelectorAll('.feedback').forEach(x => x.remove());
    if (typeof cleanup === 'function') cleanup();
  };
}
