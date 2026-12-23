import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlacement, applyPlacement, placementDone, BLOCK, PASS } from '../js/core/placement.js';
import { buildBasicIndex, STAGES } from '../js/core/words.js';
import { createState } from '../js/core/store.js';
import { seededRng } from '../js/core/choices.js';

const W = (st, i) => ({ en: `${st}w${i}`, ko: [`${st}뜻${i}`], stage: st });
const idx = buildBasicIndex(Object.fromEntries(STAGES.map(st => [st, Array.from({ length: 30 }, (_, i) => W(st, i))])));

// knows: 아이가 아는 단계들 → 그 단계 단어는 맞히고 나머지는 '몰라요'
function run(knows) {
  const p = createPlacement(idx, seededRng(4));
  let q, n = 0;
  while ((q = p.next())) {
    assert.ok(q.options.includes(q.right) && q.options.length === 4);
    p.answer(knows.includes(q.stage) ? q.right : null);
    n += 1;
  }
  return { stage: p.stage, n, asked: p.asked };
}

test('placement finds the first stage the child does not know yet', () => {
  assert.equal(run([]).stage, 'e5');
  assert.equal(run(['e5']).stage, 'e6');
  assert.equal(run(['e5', 'e6']).stage, 'm1');
  assert.equal(run(['e5', 'e6', 'm1']).stage, 'm2');
  assert.equal(run(['e5', 'e6', 'm1', 'm2']).stage, 'm3');
  assert.equal(run(STAGES).stage, 'm3');
});

test('placement stays short: at most a block per stage, ends early when the result is clear', () => {
  for (const k of [[], ['e5'], ['e5', 'e6'], STAGES]) assert.ok(run(k).n <= STAGES.length * BLOCK, `${k}`);
  assert.equal(run([]).n, 2 * (BLOCK - PASS + 1)); // 초6에서 3번, 초5에서 3번 틀리면 끝
});

test('applying the result sets the start stage and skips the right answers', () => {
  const s = createState('2026-12-21');
  assert.ok(!placementDone(s));
  const r = run(['e5', 'e6']);
  const out = applyPlacement(s, r, '2026-12-21');
  assert.equal(s.settings.basicStartStage, 'm1');
  assert.equal(out.name, '중1');
  const right = r.asked.filter(a => a.ok);
  assert.equal(out.skipped, right.length);
  const p = s.progress[right[0].key];
  assert.deepEqual([p.status, p.skipped, p.due], ['known', true, '2026-12-28']);
  assert.ok(placementDone(s));
});

test('skim: unknown words are learned, claimed words skip only when every check is right', async () => {
  const { skimAnswers } = await import('../js/games/learn-skim.js');
  const all = skimAnswers({ unknown: ['u'], checks: [{ key: 'a', ok: true }, { key: 'b', ok: true }], claimed: ['a', 'b', 'c', 'd'] });
  assert.ok(all.allRight);
  assert.deepEqual(all.answers.filter(x => x.kind === 'known').map(x => x.key).sort(), ['a', 'b', 'c', 'd']);
  assert.deepEqual(all.answers.filter(x => x.kind === 'answer').map(x => x.key), ['u']);
  const miss = skimAnswers({ unknown: [], checks: [{ key: 'a', ok: true }, { key: 'b', ok: false }], claimed: ['a', 'b', 'c'] });
  assert.ok(!miss.allRight);
  assert.deepEqual(miss.answers.filter(x => x.kind === 'known').map(x => x.key), ['a']); // c는 다음에 다시
  assert.deepEqual(miss.answers.filter(x => x.kind === 'answer').map(x => x.key), ['b']);
});

test('skim round skips the daily new-word cap, and skipped words feed the known ratio', async () => {
  const { buildRound } = await import('../js/core/games.js');
  const { applyRound } = await import('../js/core/rewards.js');
  const { knownRatio } = await import('../js/core/progress.js');
  const s = createState('2026-12-21');
  s.settings.goal.newCap = 3;
  assert.equal(buildRound('Z', s, idx, '2026-12-21', seededRng(1)).words.length, 15);
  const keys = buildRound('Z', s, idx, '2026-12-21', seededRng(1)).words.map(w => w.key);
  applyRound(s, { gameId: 'Z', answers: keys.map((key, i) => ({ key, correct: true, kind: i < 12 ? 'known' : 'answer' })) }, '2026-12-21', idx);
  assert.equal(s.progress[keys[0]].status, 'known');
  assert.equal(s.progress[keys[14]].status, 'learning');
  assert.equal(knownRatio(s), 12 / 15);
});

test('too easy: quick start skims and the child is offered the next stage', async () => {
  const { quickStartGame, levelUpOffer, acceptLevelUp } = await import('../js/core/games.js');
  const s = createState('2026-12-21');
  assert.equal(levelUpOffer(s, '2026-12-21'), null);
  s.stats.recentNew = Array(16).fill(1).concat([0, 0, 0, 0]); // 20개 중 16개 알았다
  assert.notEqual(quickStartGame(s, idx, '2026-12-21', seededRng(2)), undefined);
  assert.equal(quickStartGame(s, idx, '2026-12-21', seededRng(2)), 'Z');
  const up = levelUpOffer(s, '2026-12-21');
  assert.deepEqual(up, { from: 'e5', to: 'e6' });
  s.stats.levelUpAsked = '2026-12-21';
  assert.equal(levelUpOffer(s, '2026-12-21'), null); // 거절한 날은 다시 안 묻는다
  assert.deepEqual(levelUpOffer(s, '2026-12-22'), up);
  acceptLevelUp(s, up);
  assert.equal(s.settings.basicStartStage, 'e6');
  assert.equal(levelUpOffer(s, '2026-12-22'), null);
  s.settings.basicStartStage = 'm2'; s.stats.recentNew = Array(20).fill(1);
  assert.deepEqual(levelUpOffer(s, '2026-12-22'), { from: 'm2', to: 'm3' });
  s.settings.basicStartStage = 'm3';
  assert.equal(levelUpOffer(s, '2026-12-22'), null); // 중3이 끝
  s.stats.recentNew = Array(20).fill(0);
  assert.notEqual(quickStartGame(s, idx, '2026-12-22', () => 0.99), 'Z');
});
