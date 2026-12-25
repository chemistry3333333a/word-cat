import { daysBetween, addDays } from './date.js';

// 간격 반복: 배운 날 다음 날 → 맞히면 3일 → 7일 → 14일 → 30일 뒤에 다시. 틀리면 다시 1일부터
//   progress.box = 지금 몇 번째 간격인지(0부터), progress.due = 다시 볼 날
export const INTERVALS = [1, 3, 7, 14, 30];
const schedule = (p, today, box) => { p.box = Math.max(0, Math.min(box, INTERVALS.length - 1)); p.due = addDays(today, INTERVALS[p.box]); };
// 게임마다 믿을 수 있는 만큼만 간격을 늘린다: 찍어도 반은 맞는 O/X는 3일까지, 고르기는 7일까지, 스스로 떠올려 쓰거나 말해야 끝까지
//   progress.strong = 마지막으로 틀린 뒤에 스스로 떠올려 맞힌 적이 있는지. 있어야 '외운 단어'가 되고, 그 뒤로는 고르기로도 간격이 는다
export const RECALL_GAMES = ['C', 'F', 'U']; // 철자 맞추기, 받아쓰기, 빈칸 말하기
export const GUESS_GAMES = ['D', 'J'];       // O/X 두 가지
const boxCap = (gameId, strong) => (GUESS_GAMES.includes(gameId) ? 1 : strong ? INTERVALS.length - 1 : 2);
// 떠올리기 게임이 필요한 단어: 고르기로는 더 늘릴 수 없는 데까지 왔다
export const needsRecall = p => !!p && p.status !== 'new' && !p.strong && (p.box ?? 0) >= 2;
// 예전 기록(box·due 없음)은 마지막으로 본 다음 날을 복습일로 본다
export const dueOf = p => p.due || (p.lastSeen && p.status !== 'new' ? addDays(p.lastSeen, 1) : null);
export const isDue = (p, today) => !!p && p.status !== 'new' && !!dueOf(p) && dueOf(p) <= today;

// '아는 단어'로 넘긴 단어: 바로 외운 걸로 치되, 7일 뒤 복습에서 한 번 확인한다(틀리면 다시 배우는 단어로)
export function markKnown(state, key, today) {
  const p = getProgress(state, key);
  if (p.status !== 'new') return false;
  p.status = 'known';
  p.skipped = true;
  p.lastSeen = today;
  schedule(p, today, 2);
  return true;
}

// 자동 난이도: 최근 새 단어 20개 중 '알아요'로 넘긴 비율
export const RECENT_NEW = 20;
function noteNew(state, known) {
  const r = (state.stats.recentNew ||= []);
  r.push(known ? 1 : 0);
  if (r.length > RECENT_NEW) r.splice(0, r.length - RECENT_NEW);
}
export function knownRatio(state) {
  const r = state.stats.recentNew || [];
  return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0;
}
// 너무 쉬움: 새 단어를 15개 넘게 봤고 80% 이상을 이미 알았다
export const tooEasy = state => (state.stats.recentNew || []).length >= 15 && knownRatio(state) >= 0.8;
import { listWords, allStudiedWords, lookupWord, wordKey } from './words.js';

export function emptyDay() {
  return { newKeys: [], reviewKeys: [], dueKeys: [], rounds: 0, seconds: 0, xp: 0, correct: 0, total: 0, games: {}, goalMet: false };
}

export function ensureDay(state, today) {
  const d = state.days[today] || (state.days[today] = {});
  for (const [k, v] of Object.entries(emptyDay())) if (d[k] === undefined) d[k] = v;
  return d;
}

export function getProgress(state, key) {
  if (!state.progress[key]) {
    state.progress[key] = { status: 'new', right: 0, wrong: 0, confused: 0, lastSeen: null, learnedOn: null, lastWrongOn: null, skipped: false };
  }
  return state.progress[key];
}

function markLearned(p, day, key, today) {
  p.status = 'learning';
  p.learnedOn = today;
  schedule(p, today, 0);
  if (!day.newKeys.includes(key)) day.newKeys.push(key);
}

export function applyAnswer(state, answer, today, { isLearnGame = false, gameId = RECALL_GAMES[0] } = {}) {
  const key = wordKey(answer.key);
  const day = ensureDay(state, today);
  const p = getProgress(state, key);
  const res = { countedNew: false, countedReview: false };
  const seenBefore = p.lastSeen !== null;

  if (answer.kind === 'fav') {
    const fav = state.lists.fav;
    fav.keys = fav.keys || [];
    if (!fav.keys.includes(key)) fav.keys.push(key);
    return res;
  }
  if (answer.kind === 'confused') {
    p.confused += 1;
    p.lastSeen = today;
    return res;
  }

  // 복습일이 된 단어를 오늘 풀었다(틀려도): 오늘 밀린 양을 셀 때 쓴다
  if (p.status !== 'new' && isDue(p, today) && !day.dueKeys.includes(key)) day.dueKeys.push(key);

  if (p.status === 'new') {
    if (answer.kind === 'known' && isLearnGame && !seenBefore) {
      markKnown(state, key, today);
      noteNew(state, true);
      return res;
    } else {
      noteNew(state, false);
      markLearned(p, day, key, today);
      res.countedNew = true;
      if (!isLearnGame && !answer.correct) { p.wrong += 1; p.lastWrongOn = today; }
    }
  } else if (answer.correct) {
    p.right += 1;
    if (RECALL_GAMES.includes(gameId) && !answer.hint) p.strong = true; // 힌트를 보고 맞힌 건 떠올린 게 아니다
    // 복습일이 된 단어를 맞혀야 다음 간격으로(미리 맞힌 건 그대로). 이미 벌어진 간격은 줄이지 않는다
    if (isDue(p, today)) { const box = p.box ?? 0; schedule(p, today, Math.max(box, Math.min(box + 1, boxCap(gameId, p.strong)))); }
    if (p.status === 'learning' && p.strong && p.right - p.wrong >= 3) { p.status = 'known'; p.knownOn = today; }
    if (!isLearnGame && !day.reviewKeys.includes(key)) { day.reviewKeys.push(key); res.countedReview = true; }
  } else {
    p.wrong += 1;
    p.lastWrongOn = today;
    p.status = 'learning';
    p.strong = false;
    schedule(p, today, 0);
  }
  p.lastSeen = today;
  return res;
}

// 복습일이 된 단어가 언제나 먼저(오래 밀린 것일수록), 그다음은 많이 틀린 것·오래된 것
export function reviewScore(p, today) {
  const age = p.lastSeen ? Math.min(Math.max(daysBetween(p.lastSeen, today), 0), 14) : 14;
  const due = isDue(p, today) ? 100 + Math.min(daysBetween(dueOf(p), today), 30) : 0;
  return due + (p.wrong || 0) * 3 + (p.confused || 0) * 2 + age * 0.5 + (p.skipped ? 1 : 0);
}

// 홈 카드: 오늘 복습할 단어(밀린 것 먼저)와 다음 복습 날
export function dueSummary(state, basicIndex, today) {
  const studied = reviewCandidates(state, basicIndex).filter(w => !isNew(state, w.key));
  const due = studied.filter(w => isDue(state.progress[w.key], today))
    .sort((a, b) => dueOf(state.progress[a.key]).localeCompare(dueOf(state.progress[b.key])));
  const later = studied.map(w => dueOf(state.progress[w.key])).filter(d => d && d > today).sort();
  const next = later[0] || null;
  return { due, total: studied.length, next, nextCount: next ? later.filter(d => d === next).length : 0 };
}

const isNew = (state, key) => !state.progress[key] || state.progress[key].status === 'new';

// 오늘의 몫: 복습일이 된 단어가 먼저다. 많이 밀리면 새 단어를 반 → 1/4 → 0으로 줄이고 그만큼 복습을 늘린다
//   backlog 오늘 아침에 밀려 있던 수, left 아직 남은 수, due 오늘 더 할 밀린 복습, eased 새 단어를 줄였는지
export function reviewPlan(state, basicIndex, today) {
  const g = state.settings.goal, day = state.days[today] || {};
  const cands = reviewCandidates(state, basicIndex);
  const left = cands.filter(w => isDue(state.progress[w.key], today)).length;
  const seen = new Set(day.dueKeys || []);
  const backlog = left + seen.size, base = Math.max(10, g.reviewWords);
  const share = !g.reviewWords ? 1 : backlog > base * 5 ? 0 : backlog > base * 2 ? .25 : backlog > base ? .5 : 1;
  const wanted = Math.min(g.newWords, g.newCap), newWords = Math.ceil(wanted * share);
  const target = Math.min(g.reviewWords ? g.reviewWords + wanted - newWords : 0, cands.length);
  const right = day.reviewKeys || [], dueRight = right.filter(k => seen.has(k)).length;
  const dueTarget = Math.min(target, left + dueRight), dueDone = Math.min(dueRight, dueTarget);
  // 밀린 단어를 다 하기 전에는, 방금 배운 단어를 맞힌 것으로 복습 목표를 채울 수 없다
  const done = dueTarget < target ? dueDone + Math.min(right.length - dueDone, target - dueTarget) : dueDone;
  return { backlog, left, eased: share < 1 && newWords < wanted, newWords, newCap: Math.ceil(g.newCap * share), target, done, due: dueTarget - dueDone };
}

export function remainingNewCap(state, today, basicIndex = null) {
  const used = state.days[today]?.newKeys?.length || 0;
  const cap = basicIndex ? reviewPlan(state, basicIndex, today).newCap : state.settings.goal.newCap;
  return Math.max(0, cap - used);
}

export function newWordsLeft(state, basicIndex) {
  return listWords(state, state.settings.activeListId, basicIndex).filter(w => isNew(state, w.key)).length;
}

// bonus: 아이가 상한을 넘겨 스스로 더 배우려 할 때(상한 무시)
export function pickNewWords(state, basicIndex, n, today, { bonus = false } = {}) {
  const limit = bonus ? n : Math.min(n, remainingNewCap(state, today, basicIndex));
  if (limit <= 0) return [];
  const out = [];
  for (const w of listWords(state, state.settings.activeListId, basicIndex)) {
    if (isNew(state, w.key)) out.push(w);
    if (out.length >= limit) break;
  }
  return out;
}

export function reviewCandidates(state, basicIndex) {
  const listId = state.settings.activeListId;
  const active = listWords(state, listId, basicIndex);
  let pool = state.settings.reviewScope === 'list'
    ? active.filter(w => !isNew(state, w.key))
    : allStudiedWords(state, basicIndex);
  if (state.lists[listId]?.skipLearn) {
    const have = new Set(pool.map(w => w.key));
    pool = pool.concat(active.filter(w => isNew(state, w.key) && !have.has(w.key)));
  }
  return pool;
}

// freshFirst: 오늘 배우고 아직 맞혀 보지 않은 단어를 맨 앞에(배우자마자 게임으로 써 보게)
export function pickReviewWords(state, basicIndex, n, today, { excludeKeys = [], rng = Math.random, freshFirst = false } = {}) {
  const ex = new Set(excludeKeys);
  const day = state.days[today];
  const fresh = new Set(freshFirst && day ? (day.newKeys || []).filter(k => !(day.reviewKeys || []).includes(k)) : []);
  return reviewCandidates(state, basicIndex)
    .filter(w => !ex.has(w.key))
    .map(w => ({ w, s: reviewScore(getProgressRO(state, w.key), today) + (fresh.has(w.key) ? 1000 : 0), r: rng() }))
    .sort((a, b) => b.s - a.s || a.r - b.r)
    .slice(0, n)
    .map(x => x.w);
}

function getProgressRO(state, key) {
  return state.progress[key] || { wrong: 0, confused: 0, lastSeen: null, skipped: false };
}

export { lookupWord };
