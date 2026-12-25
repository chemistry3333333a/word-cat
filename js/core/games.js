import { weekKey } from './date.js';
import { pickNewWords, pickReviewWords, reviewCandidates, reviewPlan, remainingNewCap, tooEasy, isDue, needsRecall, RECALL_GAMES, GUESS_GAMES } from './progress.js';
import { STAGES } from './words.js';
import { activeEvents, LEARN_GAMES } from './rewards.js';
import { blankSentence, shuffle, sentenceTokens, POOL_SIZE } from './choices.js';
import { pickSituations, recordTalk } from './talk.js';
import { pickCases, recordCases } from './detective.js';
import { pickScene, recordScene, sceneList } from './scenes.js';
import { pickOrders, recordOrders } from './restaurant.js';
import { GRAMMAR_GAMES, GRAMMAR_BOSSES, BOSS_QUESTIONS } from './grammar-sets.js';
import { lookupWord } from './words.js';

const g = (id, name, group, emoji, extra = {}) => ({ id, name, group, emoji, needs: [], minWords: 4, roundSize: 8, timeLimit: null, ...extra });

export const GAMES = {
  E: g('E', '암기 카드', 'learn', '🃏'),
  K: g('K', '스와이프 점검', 'learn', '👉'),
  // 한꺼번에 훑기: 아는 단어가 많은 아이용. 모르는 것만 골라서 배운다(하루 새 단어 상한과 상관없이 15개)
  Z: g('Z', '한꺼번에 훑기', 'learn', '⚡', { roundSize: 15 }),
  A: g('A', '뜻 고르기', 'quiz', '🔤'),
  H: g('H', '문장 빈칸', 'quiz', '📝', { needs: ['ex'] }),
  L: g('L', '그림 맞히기', 'quiz', '🖼️', { needs: ['emoji'] }),
  N: g('N', '바구니 분류', 'quiz', '🧺', { needs: ['pos'] }),
  X: g('X', '조동사 퀴즈', 'quiz', '🧭', { apart: true }),
  QW: g('QW', '의문사 퀴즈', 'quiz', '❓', { apart: true }),
  QP: g('QP', '전치사 퀴즈', 'quiz', '📦', { apart: true }),
  QT: g('QT', '시제 퀴즈', 'quiz', '⏰', { apart: true }),
  QC: g('QC', '비교급 퀴즈', 'quiz', '📏', { apart: true }),
  QG: g('QG', 'to·ing 퀴즈', 'quiz', '🏃', { apart: true }),
  QJ: g('QJ', '접속사 퀴즈', 'quiz', '🪢', { apart: true }),
  B: g('B', '짝맞추기', 'speed', '🔗', { minWords: 6, roundSize: 6 }),
  D: g('D', '60초 O/X', 'speed', '⭕', { timeLimit: 60 }),
  J: g('J', '스와이프 O/X', 'speed', '↔️', { timeLimit: 60 }),
  G: g('G', '떨어지는 단어', 'speed', '🌧️'),
  C: g('C', '철자 맞추기', 'spell', '🔡'),
  F: g('F', '받아쓰기', 'spell', '🎧'),
  M: g('M', '단어 찾기', 'spell', '🔍', { needs: ['short'], roundSize: 4 }),
  O: g('O', '문장 듣고 뜻', 'listen', '👂', { needs: ['sentence'], roundSize: 6, voice: true }),
  P: g('P', '들린 단어 고르기', 'listen', '🦻', { needs: ['ex'], roundSize: 8, voice: true }),
  Q: g('Q', '문장 만들기', 'listen', '🧩', { needs: ['build'], roundSize: 6, voice: true }),
  DL: g('DL', '듣기 탐정', 'listen', '🕵️', { roundSize: 4, voice: true, apart: true }),
  RL: g('RL', '듣기 식당', 'listen', '🛎️', { roundSize: 5, voice: true, apart: true }),
  R: g('R', '문장 조립', 'build', '🧱', { needs: ['buildShort'], roundSize: 6 }),
  S: g('S', '헷갈리는 조각', 'build', '🧩', { needs: ['build'], roundSize: 6 }),
  Y: g('Y', '조동사 문장', 'build', '🔧', { roundSize: 6, apart: true }),
  BW: g('BW', '의문사 문장', 'build', '❔', { roundSize: 6, apart: true }),
  BP: g('BP', '전치사 문장', 'build', '🧳', { roundSize: 6, apart: true }),
  BT: g('BT', '시제 문장', 'build', '🕰️', { roundSize: 6, apart: true }),
  BC: g('BC', '비교급 문장', 'build', '⚖️', { roundSize: 6, apart: true }),
  BG: g('BG', 'to·ing 문장', 'build', '🧗', { roundSize: 6, apart: true }),
  BJ: g('BJ', '접속사 문장', 'build', '🧷', { roundSize: 6, apart: true }),
  T: g('T', '따라 말하기', 'speak', '🗣️', { needs: ['build'], roundSize: 6, voice: true, mic: true }),
  U: g('U', '빈칸 말하기', 'speak', '💬', { needs: ['ex', 'build'], roundSize: 6, mic: true }),
  V: g('V', '조건 말하기', 'speak', '🎙️', { needs: ['build'], roundSize: 6, mic: true }),
  W: g('W', '상황 말하기', 'speak', '🙋', { roundSize: 6, mic: true, apart: true }),
  // 상황을 골라 다섯 마디 대화를 이어 간다
  RP: g('RP', '회화 역할극', 'speak', '🎭', { roundSize: 5, mic: true, apart: true }),
  DT: g('DT', '고양이 탐정', 'read', '🔍', { roundSize: 4, apart: true }),
  RS: g('RS', '고양이 식당', 'read', '🍳', { roundSize: 5, apart: true }),
  I: g('I', '오답 보스전', 'event', '🐲', { roundSize: 12, timeLimit: 90 }),
  // 문법 보스전(문법 지도에서만): 묶음의 뜻을 섞은 10문제를 하트 3개로
  XB: g('XB', '조동사 보스', 'gboss', '👑', { roundSize: BOSS_QUESTIONS, apart: true }),
  WB: g('WB', '의문사 보스', 'gboss', '👑', { roundSize: BOSS_QUESTIONS, apart: true }),
  PB: g('PB', '전치사 보스', 'gboss', '👑', { roundSize: BOSS_QUESTIONS, apart: true }),
  TB: g('TB', '시제 보스', 'gboss', '👑', { roundSize: BOSS_QUESTIONS, apart: true }),
  CB: g('CB', '비교급 보스', 'gboss', '👑', { roundSize: BOSS_QUESTIONS, apart: true }),
  GB: g('GB', 'to·ing 보스', 'gboss', '👑', { roundSize: BOSS_QUESTIONS, apart: true }),
  JB: g('JB', '접속사 보스', 'gboss', '👑', { roundSize: BOSS_QUESTIONS, apart: true }),
};

export const GROUPS = [
  { id: 'learn', name: '배우기', emoji: '📖' },
  { id: 'quiz', name: '퀴즈', emoji: '🎯' },
  { id: 'speed', name: '스피드', emoji: '⚡' },
  { id: 'spell', name: '철자', emoji: '✏️' },
  { id: 'listen', name: '듣기', emoji: '🎧' },
  { id: 'build', name: '문장 만들기', emoji: '🧱' },
  { id: 'speak', name: '말하기', emoji: '🎤' },
  { id: 'read', name: '읽기', emoji: '🔍' },
];

const NEED_TEST = {
  ex: w => !!blankSentence(w.ex, w.en),
  emoji: w => !!w.emoji,
  pos: w => !!w.pos && w.pos !== 'other',
  short: w => w.en.replace(/[^A-Za-z]/g, '').length <= 6,
  sentence: w => !!(w.ex && w.ex.trim() && w.exKo && w.exKo.trim()),
  build: w => { const n = sentenceTokens(w.ex).length; return n >= 3 && n <= 9 && !!(w.exKo || '').trim(); },
  buildShort: w => { const n = sentenceTokens(w.ex).length; return n >= 3 && n <= 6 && !!(w.exKo || '').trim(); },
};
const NEED_REASON = { ex: '이 단어장엔 예문이 없어', emoji: '그림이 있는 단어가 부족해', pos: '품사 정보가 부족해', short: '짧은 단어가 부족해', sentence: '예문이 있는 단어가 부족해', build: '알맞은 길이의 예문이 부족해', buildShort: '짧은 예문이 부족해' };

export function eligibleWords(gameId, words) {
  const needs = GAMES[gameId].needs;
  return words.filter(w => needs.every(n => NEED_TEST[n](w)));
}

export function weeklyWrongWords(state, basicIndex, today) {
  const wk = weekKey(today);
  return Object.entries(state.progress)
    .filter(([, p]) => p.lastWrongOn && weekKey(p.lastWrongOn) === wk)
    .map(([k]) => lookupWord(state, k, basicIndex))
    .filter(Boolean);
}

// hasVoice: 영어 음성이 없는 기기에선 듣기 게임을 막는다. hasMic: 음성 인식이 없는 브라우저에선 말하기 게임을 막는다
export function gameAvailability(state, basicIndex, today, { hasVoice = true, hasMic = true } = {}) {
  const out = {};
  const hasNew = pickNewWords(state, basicIndex, 1, today).length > 0;
  const capLeft = remainingNewCap(state, today, basicIndex) > 0;
  const bonusNew = !capLeft && pickNewWords(state, basicIndex, 1, today, { bonus: true }).length > 0;
  const cands = reviewCandidates(state, basicIndex);
  const ev = activeEvents(state, today);
  for (const game of Object.values(GAMES)) {
    if (game.mic && !hasMic) {
      out[game.id] = { ok: false, reason: '이 브라우저에선 말하기를 할 수 없어' };
    } else if (game.voice && !hasVoice) {
      out[game.id] = { ok: false, reason: '이 기기엔 영어 음성이 없어' };
    } else if (game.apart) {
      out[game.id] = { ok: true }; // 단어장과 상관없이 자기 문제를 낸다
    } else if (game.group === 'learn') {
      // 하루 상한을 채워도 직접 고르면 보너스로 더 배울 수 있다(랜덤·바로 시작에서는 빠짐)
      out[game.id] = hasNew ? { ok: true } : bonusNew ? { ok: true, bonus: true } : { ok: false, reason: '새 단어가 없어' };
    } else if (game.group === 'event') {
      if (!ev.bossOpen) out[game.id] = { ok: false, reason: '주말에 열려' };
      else if (ev.bossBeaten) out[game.id] = { ok: false, reason: '이번 주 보스 처치 완료!' };
      else if (weeklyWrongWords(state, basicIndex, today).length < game.minWords) out[game.id] = { ok: false, reason: '이번 주 틀린 단어가 부족해' };
      else out[game.id] = { ok: true };
    } else if (cands.length < game.minWords) {
      out[game.id] = { ok: false, reason: '아직 배운 단어가 부족해' };
    } else if (eligibleWords(game.id, cands).length < game.minWords) {
      out[game.id] = { ok: false, reason: NEED_REASON[game.needs[0]] };
    } else out[game.id] = { ok: true };
  }
  return out;
}

// apart: 단어장과 상관없이 자기 문제를 내고 기록도 따로 남기는 게임
const APART = {
  W: { pick: pickSituations, record: recordTalk },
  RP: { pick: pickScene, record: recordScene },
  DT: { pick: pickCases, record: (state, answers) => recordCases(state, answers) },
  DL: { pick: (state, n, rng) => pickCases(state, n, rng, true), record: (state, answers) => recordCases(state, answers, true) },
  RS: { pick: pickOrders, record: (state, answers) => recordOrders(state, answers) },
  RL: { pick: (state, n, rng) => pickOrders(state, n, rng, true), record: (state, answers) => recordOrders(state, answers, true) },
  ...Object.fromEntries(Object.entries(GRAMMAR_GAMES).map(([id, { set, kind }]) => [id, { pick: kind === 'quiz' ? set.quizRound : set.buildRound, record: set.record }])),
  ...Object.fromEntries(Object.entries(GRAMMAR_BOSSES).map(([id, set]) => [id, { pick: set.bossRound, record: set.record }])),
};
// today는 다시 말할 날을 정하는 RP가 쓴다. 셋째 인자의 뜻이 다른 기록 함수(탐정·식당의 listen)는 위에서 감싸 막는다
export const recordApart = (state, gameId, answers, today) => APART[gameId]?.record(state, answers, today);

// freshFirst: 바로 시작에서 배우기 다음 판 → 방금 배운 단어로 문제를 낸다
export function buildRound(gameId, state, basicIndex, today, rng = Math.random, { freshFirst = false } = {}) {
  const game = GAMES[gameId];
  let words;
  if (game.apart) words = APART[gameId].pick(state, game.roundSize, rng);
  else if (game.group === 'learn') words = pickNewWords(state, basicIndex, game.roundSize, today, { bonus: gameId === 'Z' || remainingNewCap(state, today, basicIndex) === 0 });
  else if (game.group === 'event') words = shuffle(weeklyWrongWords(state, basicIndex, today), rng).slice(0, game.roundSize);
  else {
    const ranked = pickReviewWords(state, basicIndex, Infinity, today, { rng, freshFirst });
    // 떠올리기 게임에는 고르기로 더 갈 수 없는 단어부터
    const ripe = w => RECALL_GAMES.includes(gameId) && recallDue(state, w, today);
    words = eligibleWords(gameId, [...ranked.filter(ripe), ...ranked.filter(w => !ripe(w))]).slice(0, game.roundSize);
  }
  const basic = [...basicIndex.values()];
  const pool = shuffle(basic, rng).slice(0, POOL_SIZE).concat(words);
  return { gameId, words, pool, timeLimit: game.timeLimit, today, ...(gameId === 'RP' ? { scenes: sceneList(state) } : {}) };
}

// 전체 랜덤에서는 말하기를 뺀다(밖에서 갑자기 말하게 되지 않게)
export function pickGame({ mode = 'random', group } = {}, availability, rng = Math.random) {
  const ids = Object.values(GAMES)
    .filter(x => x.group !== 'event' && x.group !== 'gboss' && x.id !== 'Z' && availability[x.id]?.ok && !availability[x.id].bonus && (mode === 'group' ? x.group === group : x.group !== 'speak'))
    .map(x => x.id);
  return ids.length ? ids[Math.floor(rng() * ids.length)] : null;
}

// 자동 난이도: 기본 단어장에서 새 단어를 대부분 알면 다음 단계로 올리자고 권한다(거절한 날은 다시 묻지 않음)
export function levelUpOffer(state, today) {
  const i = STAGES.indexOf(state.settings.basicStartStage);
  if (state.settings.activeListId !== 'basic' || i < 0 || i >= STAGES.length - 1) return null;
  if (state.stats.levelUpAsked === today || !tooEasy(state)) return null;
  return { from: STAGES[i], to: STAGES[i + 1] };
}
export function acceptLevelUp(state, offer) {
  state.settings.basicStartStage = offer.to;
  state.stats.recentNew = [];
}

const recallDue = (state, w, today) => isDue(state.progress[w.key], today) && needsRecall(state.progress[w.key]);

// 오늘 복습: 단어장 복습 게임 중 하나(복습일이 된 단어가 먼저 나온다)
//   O/X는 찍어도 반은 맞아서 뺀다. 철자를 떠올려 볼 때가 된 단어가 모이면 철자 게임을 낸다(바로 앞 판이 철자였으면 다른 게임으로)
const RECALL_MIN = 4;
export const REVIEW_PLAY_GROUPS = ['quiz', 'speed', 'spell', 'listen', 'build'];
export function reviewGame(state, basicIndex, today, rng = Math.random, opts = {}) {
  const av = gameAvailability(state, basicIndex, today, opts);
  const ids = Object.values(GAMES).filter(g => REVIEW_PLAY_GROUPS.includes(g.group) && !g.apart && !GUESS_GAMES.includes(g.id) && av[g.id]?.ok).map(g => g.id);
  const recall = ids.filter(id => RECALL_GAMES.includes(id));
  if (recall.length && !RECALL_GAMES.includes(state.days[today]?.lastGame) && reviewCandidates(state, basicIndex).filter(w => recallDue(state, w, today)).length >= RECALL_MIN) return recall[Math.floor(rng() * recall.length)];
  return ids.length ? ids[Math.floor(rng() * ids.length)] : null;
}

// 바로 시작: 오늘 몫의 밀린 복습이 남았으면 배우기보다 먼저(방금 배웠으면 배운 단어부터 써 본다)
export const reviewFirst = (state, basicIndex, today) =>
  !LEARN_GAMES.includes(state.days[today]?.lastGame) && reviewPlan(state, basicIndex, today).due > 0;

export function quickStartGame(state, basicIndex, today, rng = Math.random, opts = {}) {
  const av = gameAvailability(state, basicIndex, today, opts);
  // 배우기만 몇 판씩 이어지면 지루하다: 방금 배우기를 했으면 이번엔 게임(방금 배운 단어로)
  if (reviewFirst(state, basicIndex, today)) {
    const id = reviewGame(state, basicIndex, today, rng, opts);
    if (id) return id;
  }
  const justLearned = LEARN_GAMES.includes(state.days[today]?.lastGame);
  if (remainingNewCap(state, today, basicIndex) > 0 && !justLearned) {
    // 새 단어를 대부분 이미 알면 한 장씩 외우기 대신 한꺼번에 훑기
    if (tooEasy(state) && av.Z?.ok) return 'Z';
    const l = pickGame({ mode: 'group', group: 'learn' }, av, rng);
    if (l) return l;
  }
  const groups = shuffle(['quiz', 'speed', 'spell', 'listen', 'build'], rng);
  for (const gr of groups) { const id = pickGame({ mode: 'group', group: gr }, av, rng); if (id) return id; }
  if (justLearned && remainingNewCap(state, today, basicIndex) > 0 && tooEasy(state) && av.Z?.ok) return 'Z';
  return pickGame({ mode: 'group', group: 'learn' }, av, rng);
}
