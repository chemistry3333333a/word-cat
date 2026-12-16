import { daysBetween } from './date.js';
import { listWords, allStudiedWords, lookupWord, wordKey } from './words.js';

export function emptyDay() {
  return { newKeys: [], reviewKeys: [], rounds: 0, seconds: 0, xp: 0, correct: 0, total: 0, games: {}, goalMet: false };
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
  if (!day.newKeys.includes(key)) day.newKeys.push(key);
}

export function applyAnswer(state, answer, today, { isLearnGame = false } = {}) {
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

  if (p.status === 'new') {
    if (answer.kind === 'known' && isLearnGame && !seenBefore) {
      p.status = 'known';
      p.skipped = true;
    } else {
      markLearned(p, day, key, today);
      res.countedNew = true;
      if (!isLearnGame && !answer.correct) { p.wrong += 1; p.lastWrongOn = today; }
    }
  } else if (answer.correct) {
    p.right += 1;
    if (p.status === 'learning' && p.right - p.wrong >= 3) p.status = 'known';
    if (!isLearnGame && !day.reviewKeys.includes(key)) { day.reviewKeys.push(key); res.countedReview = true; }
  } else {
    p.wrong += 1;
    p.lastWrongOn = today;
    p.status = 'learning';
  }
  p.lastSeen = today;
  return res;
}

export function reviewScore(p, today) {
  const age = p.lastSeen ? Math.min(Math.max(daysBetween(p.lastSeen, today), 0), 14) : 14;
  return (p.wrong || 0) * 3 + (p.confused || 0) * 2 + age * 0.5 + (p.skipped ? 1 : 0);
}

const isNew = (state, key) => !state.progress[key] || state.progress[key].status === 'new';

export function remainingNewCap(state, today) {
  const used = state.days[today]?.newKeys?.length || 0;
  return Math.max(0, state.settings.goal.newCap - used);
}

export function newWordsLeft(state, basicIndex) {
  return listWords(state, state.settings.activeListId, basicIndex).filter(w => isNew(state, w.key)).length;
}

// bonus: 아이가 상한을 넘겨 스스로 더 배우려 할 때(상한 무시)
export function pickNewWords(state, basicIndex, n, today, { bonus = false } = {}) {
  const limit = bonus ? n : Math.min(n, remainingNewCap(state, today));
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

export function pickReviewWords(state, basicIndex, n, today, { excludeKeys = [], rng = Math.random } = {}) {
  const ex = new Set(excludeKeys);
  return reviewCandidates(state, basicIndex)
    .filter(w => !ex.has(w.key))
    .map(w => ({ w, s: reviewScore(getProgressRO(state, w.key), today), r: rng() }))
    .sort((a, b) => b.s - a.s || a.r - b.r)
    .slice(0, n)
    .map(x => x.w);
}

function getProgressRO(state, key) {
  return state.progress[key] || { wrong: 0, confused: 0, lastSeen: null, skipped: false };
}

export { lookupWord };
