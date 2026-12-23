import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seededRng, shuffle, makeChoices, letterTiles, wordSearch, blankSentence, oxQuestions, checkSpelling, sentenceChoices, heardChoices, sentenceTokens, buildTiles, checkOrder, decoyWords } from '../js/core/choices.js';

const W = (en, ko) => ({ key: en, en, ko: [ko] });
const pool = [W('apple', '사과'), W('river', '강'), W('brave', '용감한'), W('quiet', '조용한'), W('heavy', '무거운'), W('fruit', '사과'), W('sky', '하늘')];

test('seededRng deterministic', () => { const a = seededRng(1), b = seededRng(1); assert.equal(a(), b()); });
test('shuffle keeps items, new array', () => { const x = [1, 2, 3, 4]; const y = shuffle(x, seededRng(2)); assert.deepEqual([...y].sort(), x); assert.notEqual(x, y); });
test('makeChoices includes answer, n items', () => {
  const c = makeChoices(pool[0], pool, 4, 'ko', seededRng(3));
  assert.equal(c.length, 4); assert.ok(c.includes('사과'));
});
test('makeChoices never duplicates meaning', () => {
  for (let s = 0; s < 20; s++) { const c = makeChoices(pool[0], pool, 4, 'ko', seededRng(s)); assert.equal(new Set(c).size, c.length); }
});
test('makeChoices en field', () => assert.ok(makeChoices(pool[1], pool, 4, 'en', seededRng(4)).includes('river')));
test('makeChoices prefers wrong answers of the same part of speech', () => {
  const P = (en, ko, pos) => ({ key: en, en, ko: [ko], pos });
  const verbs = ['jump', 'swim', 'sing', 'read', 'cook'].map((e, i) => P(e, '동사' + i + '하다', 'verb'));
  const nouns = Array.from({ length: 40 }, (_, i) => P('thing' + i, '물건' + i, 'noun'));
  const ans = P('run', '달리다', 'verb');
  for (let s = 0; s < 20; s++) {
    const c = makeChoices(ans, [...nouns, ...verbs, ans], 4, 'ko', seededRng(s));
    assert.ok(c.filter(x => x.startsWith('동사')).length === 3, c.join(','));
  }
  // similar:false는 예전처럼 아무 단어나 → 명사가 섞인다
  const mixed = Array.from({ length: 20 }, (_, s) => makeChoices(ans, [...nouns, ...verbs, ans], 4, 'ko', seededRng(s), { similar: false }));
  assert.ok(mixed.some(c => c.some(x => x.startsWith('물건'))));
});
test('makeChoices en: look-alike spellings come first among the same part of speech', () => {
  const P = (en, pos) => ({ key: en, en, ko: [en + '뜻'], pos });
  const pool = [P('brave', 'adj'), P('brain', 'noun'), P('bread', 'noun'), P('kitten', 'noun'), P('ocean', 'noun'), P('pencil', 'noun'), P('rabbit', 'noun')];
  const ans = P('break', 'noun');
  let hits = 0;
  for (let s = 0; s < 30; s++) hits += makeChoices(ans, pool, 3, 'en', seededRng(s)).filter(x => ['brain', 'bread'].includes(x)).length;
  assert.ok(hits >= 45, `look-alikes picked ${hits}/60`);
});
test('makeChoices small pool returns what it can', () => assert.equal(makeChoices(pool[0], pool.slice(0, 2), 4, 'ko', seededRng(5)).length, 2));
test('letterTiles contains all letters plus extras', () => {
  const t = letterTiles('look after', 3, seededRng(6));
  assert.equal(t.length, 9 + 3);
  for (const ch of 'lookafter') assert.ok(t.includes(ch));
});
test('wordSearch places words inside grid and cells spell word', () => {
  const { grid, placed } = wordSearch(['brave', 'hope', 'huge', 'eye'], 6, seededRng(7));
  assert.equal(grid.length, 6); assert.ok(grid.every(r => r.length === 6 && r.every(c => /^[A-Z]$/.test(c))));
  assert.ok(placed.length >= 3);
  for (const p of placed) {
    assert.equal(p.cells.map(([r, c]) => grid[r][c]).join(''), p.en.toUpperCase());
    const rows = new Set(p.cells.map(x => x[0])), cols = new Set(p.cells.map(x => x[1]));
    assert.ok(rows.size === 1 || cols.size === 1);
  }
});
test('wordSearch skips too long words', () => assert.equal(wordSearch(['elephant'], 6, seededRng(8)).placed.length, 0));
test('blankSentence word boundary', () => assert.equal(blankSentence('Cats can catch mice.', 'cat'), null));
test('blankSentence case-insensitive', () => assert.deepEqual(blankSentence('Apple is red.', 'apple'), { before: '', after: ' is red.' }));
test('blankSentence phrase', () => assert.deepEqual(blankSentence('Please look after my dog.', 'look after'), { before: 'Please ', after: ' my dog.' }));
test('oxQuestions count, mix, false meanings wrong', () => {
  const qs = oxQuestions(pool.slice(0, 5), pool, 20, seededRng(9));
  assert.equal(qs.length, 20);
  const t = qs.filter(q => q.isTrue).length; assert.ok(t >= 6 && t <= 14, String(t));
  for (const q of qs) if (!q.isTrue) assert.ok(!q.word.ko.includes(q.shownKo)); else assert.ok(q.word.ko.includes(q.shownKo));
});
test('checkSpelling', () => { assert.equal(checkSpelling('  Look   After ', 'look after'), true); assert.equal(checkSpelling('aple', 'apple'), false); });

test('sentenceChoices: 4 distinct Korean sentences incl. the answer', () => {
  const mk = (en, exKo) => ({ key: en, en, ko: [en], ex: 'x', exKo });
  const ans = mk('a', '나는 사과를 먹는다.');
  const pool = [mk('b', '그는 달린다.'), mk('c', '나는 사과를 먹는다.'), mk('d', ''), mk('e', '비가 온다.'), mk('f', '하늘이 파랗다.'), mk('g', '그는 달린다.')];
  const out = sentenceChoices(ans, pool, 4, seededRng(3));
  assert.equal(out.length, 4); assert.equal(new Set(out).size, 4);
  assert.ok(out.includes('나는 사과를 먹는다.')); assert.ok(!out.includes(''));
});

test('heardChoices: answer + 3 words that are NOT in the sentence', () => {
  const mk = en => ({ key: en, en, ko: [en] });
  const ans = { key: 'bread', en: 'bread', ex: 'I eat bread every morning.' };
  const pool = ['eat', 'morning', 'cat', 'dog', 'sun', 'bread', 'every'].map(mk);
  const out = heardChoices(ans, pool, 4, seededRng(2));
  assert.equal(out.length, 4); assert.ok(out.includes('bread'));
  for (const x of ['eat', 'morning', 'every']) assert.ok(!out.includes(x), x);
});
test('sentenceTokens: words without end punctuation, commas dropped', () => {
  assert.deepEqual(sentenceTokens('It was cold. However, we played outside.'), ['It', 'was', 'cold', 'However', 'we', 'played', 'outside']);
  assert.deepEqual(sentenceTokens("Don't run in the hall!"), ["Don't", 'run', 'in', 'the', 'hall']);
});
test('buildTiles: same tokens, shuffled out of order when possible', () => {
  const t = ['I', 'eat', 'bread', 'every', 'morning'];
  const s = buildTiles(t, seededRng(1));
  assert.deepEqual([...s].sort(), [...t].sort());
  assert.notDeepEqual(s, t);
});
test('checkOrder compares token text (duplicates ok)', () => {
  assert.equal(checkOrder(['the', 'cat', 'saw', 'the', 'dog'], ['the', 'cat', 'saw', 'the', 'dog']), true);
  assert.equal(checkOrder(['the', 'dog', 'saw', 'the', 'cat'], ['the', 'cat', 'saw', 'the', 'dog']), false);
});

test('decoyWords: single words not already in the sentence', () => {
  const mk = en => ({ key: en, en, ko: [en] });
  const pool = ['eat', 'Bread', 'ice cream', 'cat', 'dog', 'sun', 'cat'].map(mk);
  const out = decoyWords(['I', 'eat', 'bread'], pool, 2, seededRng(4));
  assert.equal(out.length, 2); assert.equal(new Set(out).size, 2);
  for (const x of out) { assert.ok(!['eat', 'bread', 'ice cream'].includes(x.toLowerCase()), x); assert.ok(!x.includes(' ')); }
});
test('picture quiz leaves out words that share the picture', async () => {
  const { otherPictures } = await import('../js/core/choices.js');
  const pool = [{ en: 'virus', emoji: '🦠' }, { en: 'dog', emoji: '🐶' }, { en: 'idea', emoji: '' }];
  assert.deepEqual(otherPictures({ en: 'infection', emoji: '🦠' }, pool).map(w => w.en), ['dog', 'idea']);
});
