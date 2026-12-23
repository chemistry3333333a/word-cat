import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODAL } from '../js/core/modal.js';
import { WH_SET, PREP_SET, GRAMMAR_GAMES } from '../js/core/grammar-sets.js';
import { buildRound, GAMES, recordApart } from '../js/core/games.js';
import { buildGameMap } from '../js/core/game-map.js';
import { sentenceTokens, seededRng } from '../js/core/choices.js';
import { createState } from '../js/core/store.js';

const low = s => s.toLowerCase();
const SETS = [[MODAL, 15], [WH_SET, 15], [PREP_SET, 18]];

for (const [set, meanings] of SETS) {
  const byId = new Map(set.topics.map(m => [m.id, m]));
  const find = (fn, answer) => set.ITEMS.find(x => x.fn === fn && (!answer || x.answer === answer));

  test(`${set.name}: every meaning has 5+ sentences with one blank, short enough to build`, () => {
    assert.equal(set.topics.length, meanings);
    assert.equal(new Set(set.topics.map(m => m.meaning)).size, meanings);
    for (const m of set.topics) {
      assert.ok(m.items.length >= 5, m.id);
      for (const [text, ko, answer] of m.items) {
        assert.equal(text.split('___').length, 2, text);
        assert.ok(ko.trim() && m.alike.includes(answer), text);
      }
      for (const p of m.pair || []) assert.ok(!m.alike.includes(p), `${m.id} pair ${p}`);
      for (const c of m.close || []) assert.ok(byId.has(c), `${m.id} close ${c}`);
    }
    assert.equal(new Set(set.ITEMS.map(x => x.key)).size, set.ITEMS.length);
    assert.equal(new Set(set.ITEMS.map(x => x.ex)).size, set.ITEMS.length);
    for (const it of set.ITEMS) {
      const n = sentenceTokens(it.ex).length;
      assert.ok(n >= 3 && n <= 10, it.ex);
      assert.ok(!it.ex.includes('___') && /^[A-Z]/.test(it.ex), it.ex);
    }
  });

  test(`${set.name}: fill options are four, one right, wrong ones never fit the meaning`, () => {
    for (let seed = 0; seed < 5; seed++) {
      for (const it of set.ITEMS) {
        const opts = set.fillOptions(it, seededRng(seed));
        const m = byId.get(it.fn);
        assert.equal(new Set(opts).size, 4, it.ex);
        assert.equal(opts.filter(o => low(o) === it.answer).length, 1, it.ex);
        for (const o of opts) if (low(o) !== it.answer) assert.ok(!m.alike.includes(low(o)), `${it.ex}: ${o}`);
        for (const p of m.pair || []) assert.ok(opts.map(low).includes(p), `${it.ex} misses ${p}`);
        if (it.first) assert.ok(opts.every(o => /^[A-Z]/.test(o)), it.ex);
      }
    }
  });

  test(`${set.name}: meaning options are four, never a close meaning, never naming the word`, () => {
    for (const it of set.ITEMS) {
      const opts = set.meaningOptions(it, seededRng(3));
      const m = byId.get(it.fn);
      assert.equal(new Set(opts).size, 4, it.ex);
      assert.ok(opts.includes(m.meaning), it.ex);
      for (const c of m.close || []) assert.ok(!opts.includes(byId.get(c).meaning), it.ex);
      for (const o of opts) assert.ok(!/[a-z]/i.test(o), `meaning gives the word away: ${o}`);
    }
  });

  test(`${set.name}: build decoys are words missing from the sentence and wrong for its meaning`, () => {
    for (const it of set.ITEMS) {
      const d = set.decoys(it, 2, seededRng(4));
      const tokens = sentenceTokens(it.ex).map(low);
      const ok = byId.get(it.fn).alike.flatMap(x => x.split(' '));
      assert.equal(d.length, 2, it.ex);
      for (const x of d) assert.ok(!tokens.includes(low(x)) && !ok.includes(low(x)), `${it.ex}: ${x}`);
    }
  });

  test(`${set.name}: the same word used two ways is asked against its other meaning`, () => {
    const shared = set.topics.flatMap(m => m.items.map(([, , a]) => [m.id, a]))
      .filter(([id, a], _, all) => all.some(([id2, a2]) => id2 !== id && a2 === a));
    for (const [id, a] of shared) {
      const others = set.topics.filter(m => m.id !== id && !(byId.get(id).close || []).includes(m.id) && m.items.some(([, , x]) => x === a));
      const opts = set.meaningOptions(find(id, a), seededRng(1));
      assert.ok(others.slice(0, 3).every(m => opts.includes(m.meaning)), `${id} ${a}`);
    }
  });
}

test('grammar games: a quiz round mixes fill and meaning questions over different meanings', () => {
  const s = createState('2026-12-20');
  for (const [id, { kind }] of Object.entries(GRAMMAR_GAMES)) {
    const r = buildRound(id, s, new Map(), '2026-12-20', seededRng(2));
    assert.equal(r.words.length, GAMES[id].roundSize, id);
    assert.equal(new Set(r.words.map(q => q.fn)).size, r.words.length, id);
    if (kind === 'quiz') assert.ok(r.words.every(q => q.options.includes(q.right)), id);
    else assert.ok(r.words.every(w => w.decoys.length === 2 && w.exKo), id);
  }
  const types = new Set();
  for (let i = 0; i < 20; i++) PREP_SET.questions(PREP_SET.ITEMS.slice(0, 8), seededRng(i)).forEach(q => types.add(q.type));
  assert.deepEqual([...types].sort(), ['fill', 'meaning']);
});

test('grammar games: missed sentences are recorded apart per topic and come back more often', () => {
  const s = createState('2026-12-20');
  const count = st => { let n = 0; for (let i = 0; i < 300; i++) n += WH_SET.pick(st, 8, seededRng(i)).some(x => x.fn === 'howmuch'); return n; };
  const before = count(s);
  recordApart(s, 'BW', WH_SET.ITEMS.filter(x => x.fn === 'howmuch').map(x => ({ key: x.key, correct: false, kind: 'answer' })));
  assert.ok(count(s) > before + 20, `${before} -> ${count(s)}`);
  const missed = WH_SET.pick(s, 15, seededRng(1)).find(x => x.fn === 'howmuch');
  assert.equal(s.stats.wh[missed.key].missed, true);
  recordApart(s, 'QW', [{ key: missed.key, correct: true, kind: 'answer' }]);
  assert.deepEqual(s.stats.wh[missed.key], { right: 1, wrong: 1, missed: false });
  assert.equal(s.stats.modal, undefined);
  assert.equal(s.stats.prep, undefined);
  assert.equal(Object.keys(s.progress).length, 0);
});

test('modal: must as duty is asked against must as a guess; don\'t have to comes with must not', () => {
  const must = MODAL.ITEMS.find(x => x.fn === 'duty' && x.answer === 'must');
  assert.ok(MODAL.meaningOptions(must, seededRng(1)).includes(MODAL.topics.find(m => m.id === 'sure').meaning));
  const noNeed = MODAL.ITEMS.find(x => x.fn === 'noneed');
  assert.ok(MODAL.fillOptions(noNeed, seededRng(1)).includes('must not'));
});

test('every meaning has a short tip that names its words', () => {
  for (const [set] of SETS) for (const t of set.topics) {
    assert.ok(t.tip && t.tip.length <= 80, `${set.name} ${t.id}`);
    const words = [...new Set(t.items.map(([, , a]) => a))];
    assert.ok(words.some(w => low(t.tip).includes(w.split(' ')[0])), `${set.name} ${t.id} tip should mention its word`);
  }
});

test('stars per meaning grow with sentences answered right, and drop back when the last try was wrong', () => {
  const s = createState('2026-12-20');
  const duty = () => MODAL.mastery(s).find(t => t.id === 'duty');
  assert.deepEqual([duty().stars, duty().tried], [0, false]);
  const items = MODAL.ITEMS.filter(x => x.fn === 'duty');
  const right = k => MODAL.record(s, items.slice(0, k).map(x => ({ key: x.key, correct: true, kind: 'answer' })));
  right(1); assert.equal(duty().stars, 1);
  right(3); assert.equal(duty().stars, 2);
  right(6); assert.equal(duty().stars, 3);
  MODAL.record(s, [{ key: items[0].key, correct: false, kind: 'answer' }]);
  assert.equal(duty().stars, 2);
  assert.deepEqual(duty().words, ['must', 'has to', 'have to']);
  assert.equal(duty().examples.length, 3);
});

test('a meaning never answered comes with a learn card, only until it is answered', () => {
  const s = createState('2026-12-20');
  const first = WH_SET.quizRound(s, 8, seededRng(1));
  assert.ok(first.every(q => q.intro && q.tip));
  WH_SET.record(s, first.slice(0, 3).map(q => ({ key: q.key, correct: false, kind: 'answer' })));
  const done = new Set(first.slice(0, 3).map(q => q.fn));
  for (let i = 0; i < 10; i++) {
    for (const w of WH_SET.buildRound(s, 6, seededRng(i))) assert.equal(!!w.intro, !done.has(w.fn), w.ex);
  }
});

test('weak grammar lists missed meanings across topics, lowest right rate first', async () => {
  const { weakGrammar } = await import('../js/core/grammar-sets.js');
  const s = createState('2026-12-20');
  assert.deepEqual(weakGrammar(s), []);
  const one = (set, fn) => set.ITEMS.find(x => x.fn === fn).key;
  PREP_SET.record(s, [{ key: one(PREP_SET, 'attime'), correct: false }, { key: one(PREP_SET, 'attime'), correct: true }]);
  WH_SET.record(s, [{ key: one(WH_SET, 'howmuch'), correct: false }, { key: one(WH_SET, 'howmuch'), correct: false }]);
  MODAL.record(s, [{ key: one(MODAL, 'shall'), correct: true }]);
  const w = weakGrammar(s);
  assert.deepEqual(w.map(t => [t.label, t.id]), [['의문사', 'howmuch'], ['전치사', 'attime']]);
  assert.equal(w[1].rate, 0.5);
});

test('grammar games live on the grammar map, not the game map', () => {
  const keys = buildGameMap(createState('2026-12-20')).zones[0].levels.map(l => l.key);
  for (const id of Object.keys(GRAMMAR_GAMES)) assert.ok(!keys.includes(id), id);
  assert.equal(keys.length, 12);
});

test('grammar bosses: ten mixed questions with no learn cards, wins counted apart, never picked at random', async () => {
  const { GRAMMAR_BOSSES, recordGrammarBoss, grammarBossWins, BOSS_QUESTIONS } = await import('../js/core/grammar-sets.js');
  const { buildRound, pickGame, gameAvailability } = await import('../js/core/games.js');
  for (const id of Object.keys(GRAMMAR_BOSSES)) {
    const s = createState('2026-12-20');
    const r = buildRound(id, s, new Map(), '2026-12-20', seededRng(3));
    assert.equal(r.words.length, BOSS_QUESTIONS);
    assert.equal(new Set(r.words.map(q => q.fn)).size, BOSS_QUESTIONS, `${id} one sentence per meaning`);
    assert.ok(r.words.every(q => q.options.includes(q.right) && !q.intro), id);
    assert.equal(grammarBossWins(s, id), 0);
    recordGrammarBoss(s, id); recordGrammarBoss(s, id);
    assert.equal(grammarBossWins(s, id), 2);
  }
  const av = gameAvailability(createState('2026-12-20'), new Map(), '2026-12-20');
  for (let k = 0; k < 40; k++) assert.ok(!['XB', 'WB', 'PB'].includes(pickGame({ mode: 'random' }, av, seededRng(k))));
});

test('the cat names the meaning of the wrong pick', () => {
  const sure = MODAL.ITEMS.find(x => x.fn === 'sure');
  const line = MODAL.mixUp({ ...sure, type: 'fill', right: sure.answer }, 'might');
  assert.match(line, /might’ = ~일지도 모른다/);
  assert.match(line, /냥/);
  // 모르는 말을 고르면 그 뜻의 설명
  assert.equal(MODAL.mixUp({ ...sure, type: 'fill', right: sure.answer }, 'xyz'), `냥이 힌트: ${MODAL.topics.find(t => t.id === 'sure').tip}`);
  const duty = MODAL.ITEMS.find(x => x.fn === 'duty' && x.answer === 'must');
  assert.match(MODAL.mixUp({ ...duty, type: 'meaning', word: 'must' }, '~임에 틀림없다 (강한 추측)'), /일 때도 있지만, 여기선 ‘~해야 한다/);
});

test('the cat explains a word by its most common meaning', () => {
  const it = MODAL.ITEMS.find(x => x.fn === 'forbid');
  assert.match(MODAL.mixUp({ ...it, type: 'fill', right: it.answer }, 'will'), /‘will’ = ~할 것이다/);
});

// 시제·비교급·to부정사·접속사: 문장마다 틀린 보기가 따로 있다
import { TENSE_SET, COMPARE_SET, VERBING_SET, CONJ_SET, GRAMMAR_SETS, grammarMixUp } from '../js/core/grammar-sets.js';

const OWN = [[TENSE_SET, 'QT', 'TB'], [COMPARE_SET, 'QC', 'CB'], [VERBING_SET, 'QG', 'GB'], [CONJ_SET, 'QJ', 'JB']];
for (const [set, quiz, boss] of OWN) {
  const byId = new Map(set.topics.map(m => [m.id, m]));

  test(`${set.name}: 11 meanings, each sentence has one blank and three wrong forms that differ from the answer`, () => {
    assert.equal(set.topics.length, 11);
    assert.equal(new Set(set.topics.map(m => m.meaning)).size, 11);
    for (const m of set.topics) {
      assert.ok(m.items.length >= 6, m.id);
      assert.ok(!/[a-z]/i.test(m.meaning), m.meaning);
      for (const c of m.close || []) assert.ok(byId.has(c) && c !== m.id, `${m.id} close ${c}`);
      for (const [text, ko, answer, wrongs] of m.items) {
        assert.equal(text.split('___').length, 2, text);
        assert.ok(ko.trim(), text);
        assert.equal(answer, answer.toLowerCase(), text);
        assert.equal(wrongs.length, 3, text);
        assert.equal(new Set([answer, ...wrongs]).size, 4, text);
      }
    }
    assert.equal(new Set(set.ITEMS.map(x => x.ex)).size, set.ITEMS.length);
    for (const it of set.ITEMS) {
      const n = sentenceTokens(it.ex).length;
      assert.ok(n >= 3 && n <= 10, it.ex);
      assert.ok(/^[A-Z]/.test(it.ex), it.ex);
    }
  });

  test(`${set.name}: fill options are the answer and its own wrong forms, capitalized at the start`, () => {
    for (let seed = 0; seed < 5; seed++) for (const it of set.ITEMS) {
      const opts = set.fillOptions(it, seededRng(seed));
      assert.equal(new Set(opts).size, 4, it.ex);
      assert.deepEqual(opts.map(low).sort(), [it.answer, ...it.wrongs].map(low).sort(), it.ex);
      if (it.first) assert.ok(opts.every(o => /^[A-Z]/.test(o)), it.ex);
    }
  });

  test(`${set.name}: meaning options are four and never two close meanings; build decoys are not in the sentence`, () => {
    for (const it of set.ITEMS) {
      const opts = set.meaningOptions(it, seededRng(3));
      const m = byId.get(it.fn);
      assert.equal(new Set(opts).size, 4, it.ex);
      assert.ok(opts.includes(m.meaning), it.ex);
      for (const c of m.close || []) assert.ok(!opts.includes(byId.get(c).meaning), it.ex);
      const d = set.decoys(it, 2, seededRng(4));
      const tokens = sentenceTokens(it.ex).map(low);
      assert.equal(d.length, 2, it.ex);
      for (const x of d) assert.ok(!tokens.includes(low(x)), `${it.ex}: ${x}`);
    }
  });

  test(`${set.name}: a round per game, the boss has ten questions and records are kept apart`, () => {
    const s = createState('2026-12-20');
    const r = buildRound(boss, s, new Map(), '2026-12-20', seededRng(1));
    assert.equal(r.words.length, 10);
    assert.equal(buildRound(quiz, s, new Map(), '2026-12-20', seededRng(1)).words.length, 8);
    recordApart(s, quiz, [{ key: r.words[0].key, correct: false, kind: 'answer' }]);
    assert.equal(s.stats[set.name][r.words[0].key].missed, true);
  });
}

test('own wrong forms: the cat contrasts a meaning when the pick is another answer, else repeats the rule', () => {
  const fill = (set, answer) => set.questions([set.ITEMS.find(x => x.answer === answer)], () => 0.9)[0];
  assert.match(grammarMixUp('QT', fill(TENSE_SET, 'plays'), 'play'), /-s/);
  assert.equal(grammarMixUp('QC', fill(COMPARE_SET, 'taller'), 'tallest'), '‘taller’ = 더 ~한 (짧은 말), ‘tallest’ = 가장 ~한 (짧은 말). 헷갈리지 마냥!');
  assert.equal(grammarMixUp('QJ', fill(CONJ_SET, 'because'), 'so'), '‘because’ = 왜냐하면 (이유), ‘so’ = 그래서 (결과). 헷갈리지 마냥!');
});

test('grammar map order follows school: tense, modals, comparison, wh, prepositions, to·ing, conjunctions', () => {
  assert.deepEqual(GRAMMAR_SETS.map(g => g.set.label), ['시제', '조동사', '비교급·최상급', '의문사', '전치사', 'to부정사·동명사', '접속사']);
  const s = createState('2026-12-20');
  assert.ok(!buildGameMap(s).zones[0].levels.some(l => GAMES[l.key].group === 'gboss' || ['QT', 'QC', 'QG', 'QJ', 'BT', 'BC', 'BG', 'BJ'].includes(l.key)));
  // 틀린 동사 모양 조각이 먼저 섞인다: She is drawing… → draws
  assert.ok(TENSE_SET.decoys(TENSE_SET.ITEMS.find(x => x.answer === 'is drawing'), 2, seededRng(1)).includes('draws'));
});
