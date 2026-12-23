// 수준 진단: 초5~중3 단어를 단계별로 몇 개씩 물어서 어디부터 배우면 좋을지 정한다
//   초6부터 시작 → 통과하면 위 단계, 못 하면 아래 단계. 한 단계에 BLOCK문제, PASS개 맞히면 통과(그 전에 결과가 정해지면 바로 넘어감)
//   시작 단계 = 처음으로 통과하지 못한 단계(다 통과하면 중3). 맞힌 단어는 '아는 단어'로 넘긴다
import { STAGES, STAGE_NAMES } from './words.js';
import { shuffle, makeChoices } from './choices.js';
import { markKnown } from './progress.js';

export const BLOCK = 8, PASS = 6, START = 1;

export function createPlacement(basicIndex, rng = Math.random) {
  const all = [...basicIndex.values()].filter(w => (w.ko || []).length);
  const decks = STAGES.map(st => shuffle(all.filter(w => w.stage === st), rng));
  const used = STAGES.map(() => 0);
  const passed = {};
  const asked = [];
  let si = START, right = 0, wrong = 0, result = null, current = null;

  function next() {
    if (result !== null) return null;
    const w = decks[si][used[si]++];
    if (!w) { result = si; return null; } // 단어가 모자라면 여기서
    current = { word: w, stage: STAGES[si], options: makeChoices(w, all, 4, 'ko', rng, { similar: false }), right: w.ko[0] };
    return current;
  }

  function decide(pass) {
    passed[si] = pass;
    right = wrong = 0;
    if (pass) {
      if (si === STAGES.length - 1) result = si;
      else if (passed[si + 1] === false) result = si + 1;
      else si += 1;
    } else if (si === 0) result = 0;
    else if (passed[si - 1] === true) result = si;
    else si -= 1;
  }

  // picked: 고른 뜻(모르면 null)
  function answer(picked) {
    if (!current) return false;
    const ok = picked === current.right;
    asked.push({ key: current.word.key, stage: current.stage, ok });
    current = null;
    if (ok) right += 1; else wrong += 1;
    if (right >= PASS) decide(true);
    else if (wrong > BLOCK - PASS) decide(false);
    return ok;
  }

  return {
    next, answer, asked,
    get done() { return result !== null; },
    get stage() { return result === null ? null : STAGES[result]; },
    get level() { return si; }, // 지금 묻는 단계(진행 표시용)
  };
}

// 결과 적용: 시작 단계를 바꾸고 맞힌 단어는 아는 단어로(7일 뒤 확인)
export function applyPlacement(state, { stage, asked }, today) {
  state.settings.basicStartStage = stage;
  let skipped = 0;
  for (const a of asked) if (a.ok && markKnown(state, a.key, today)) skipped += 1;
  state.stats.placement = { on: today, stage, right: asked.filter(a => a.ok).length, total: asked.length };
  state.stats.recentNew = [];
  return { stage, name: STAGE_NAMES[stage], skipped };
}

export const placementDone = state => !!state.stats.placement;
