import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wordKey, parsePaste, enrich, buildBasicIndex, listWords, addWordsToList, allStudiedWords } from '../js/core/words.js';
import { createState } from '../js/core/store.js';

const W = (en, stage, extra = {}) => ({ en, ko: [en + '뜻'], ex: `I like ${en}.`, exKo: '해석', pos: 'noun', emoji: '', stage, ...extra });
const stages = { e5: [W('apple', 'e5', { emoji: '🍎' }), W('river', 'e5')], e6: [W('brave', 'e6', { pos: 'adj' })], m1: [W('decide', 'm1', { pos: 'verb' })], m2: [] };
const idx = buildBasicIndex(stages);

test('wordKey normalizes', () => assert.equal(wordKey('  Apple '), 'apple'));
test('parsePaste formats', () => {
  const r = parsePaste('\uFEFFapple\t사과, 사과나무\n\nbrave - 용감한\nriver,강\nquiet 조용한\nhello\n  Apple\t사과 \n');
  assert.deepEqual(r.words, [
    { en: 'apple', ko: ['사과', '사과나무'] }, { en: 'brave', ko: ['용감한'] },
    { en: 'river', ko: ['강'] }, { en: 'quiet', ko: ['조용한'] }]);
  assert.equal(r.skipped, 1);
});
test('parsePaste keeps phrases with tab', () => assert.equal(parsePaste('look after\t돌보다').words[0].en, 'look after'));
test('parsePaste handles CRLF and slash meanings', () => assert.deepEqual(parsePaste('run\t달리다/운영하다\r\n').words[0].ko, ['달리다', '운영하다']));
test('buildBasicIndex keys and stage', () => { assert.equal(idx.get('brave').stage, 'e6'); assert.equal(idx.get('brave').key, 'brave'); });
test('enrich fills from basic', () => {
  const w = enrich({ key: 'apple', en: 'apple', ko: ['사과'], ex: '', exKo: '', pos: '', emoji: '' }, idx);
  assert.equal(w.emoji, '🍎'); assert.equal(w.pos, 'noun'); assert.equal(w.ex, 'I like apple.'); assert.deepEqual(w.ko, ['사과']);
});
test('enrich unknown word gets pos other', () => assert.equal(enrich({ key: 'zzz', en: 'zzz', ko: ['?'] }, idx).pos, 'other'));
test('listWords basic in stage order', () => {
  const s = createState('2026-12-16');
  assert.deepEqual(listWords(s, 'basic', idx).map(w => w.key), ['apple', 'river', 'brave', 'decide']);
});
test('listWords basic respects start stage', () => {
  const s = createState('2026-12-16'); s.settings.basicStartStage = 'e6';
  assert.deepEqual(listWords(s, 'basic', idx).map(w => w.key), ['brave', 'decide']);
});
test('addWordsToList merges same key and shares progress key', () => {
  const s = createState('2026-12-16');
  s.lists.a = { id: 'a', name: 'A', skipLearn: false, keys: [] };
  s.lists.b = { id: 'b', name: 'B', skipLearn: false, keys: [] };
  assert.deepEqual(addWordsToList(s, 'a', [{ en: 'Apple', ko: ['사과'] }, { en: 'sky', ko: ['하늘'] }], idx), { added: 2, merged: 0 });
  assert.deepEqual(addWordsToList(s, 'b', [{ en: 'apple', ko: ['사과나무'] }], idx), { added: 1, merged: 0 });
  assert.deepEqual(addWordsToList(s, 'a', [{ en: 'apple', ko: ['사과'] }], idx), { added: 0, merged: 1 });
  assert.deepEqual(Object.keys(s.customWords).sort(), ['apple', 'sky']);
  assert.deepEqual(s.customWords.apple.ko, ['사과', '사과나무']);
  assert.deepEqual(s.lists.b.keys, ['apple']);
  const lw = listWords(s, 'a', idx);
  assert.equal(lw[0].emoji, '🍎'); assert.equal(lw[1].pos, 'other');
});
test('listWords fav uses basic words', () => {
  const s = createState('2026-12-16'); s.lists.fav.keys = ['brave'];
  assert.equal(listWords(s, 'fav', idx)[0].ko[0], 'brave뜻');
});
test('allStudiedWords excludes new', () => {
  const s = createState('2026-12-16');
  s.progress.apple = { status: 'learning' }; s.progress.river = { status: 'new' }; s.progress.brave = { status: 'known' };
  assert.deepEqual(allStudiedWords(s, idx).map(w => w.key).sort(), ['apple', 'brave']);
});

test('editWord fixes meaning and example in place, keeping the key and progress', async () => {
  const { editWord } = await import('../js/core/words.js');
  const s = createState('2026-12-20');
  s.lists.t = { id: 't', name: 't', skipLearn: false, keys: [] };
  addWordsToList(s, 't', [{ en: 'brave', ko: ['용감한'] }], new Map());
  s.progress.brave = { status: 'learning', right: 2 };
  const r = editWord(s, 't', 'brave', { en: 'Brave', ko: ['용감한', ' 씩씩한 ', ''], ex: 'He is brave.', exKo: '그는 용감해.' });
  assert.deepEqual([r.ok, r.key], [true, 'brave']);
  assert.deepEqual(s.customWords.brave.ko, ['용감한', '씩씩한']);
  assert.equal(s.customWords.brave.en, 'Brave');
  assert.equal(s.customWords.brave.ex, 'He is brave.');
  assert.equal(s.progress.brave.right, 2);
  assert.equal(editWord(s, 't', 'brave', { en: 'brave', ko: [] }).ok, false);
  assert.equal(editWord(s, 't', 'nope', { en: 'x', ko: ['y'] }).ok, false);
});

test('editWord with a new spelling moves the word and its progress, or merges into an existing one', async () => {
  const { editWord } = await import('../js/core/words.js');
  const s = createState('2026-12-20');
  s.lists.t = { id: 't', name: 't', skipLearn: false, keys: [] };
  addWordsToList(s, 't', [{ en: 'recieve', ko: ['받다'] }, { en: 'river', ko: ['강'] }], new Map());
  s.progress.recieve = { status: 'learning', right: 3 };
  const r = editWord(s, 't', 'recieve', { en: 'receive', ko: ['받다'] });
  assert.deepEqual([r.ok, r.key, r.merged], [true, 'receive', false]);
  assert.deepEqual(s.lists.t.keys, ['receive', 'river']);
  assert.equal(s.progress.receive.right, 3);
  assert.equal(s.progress.recieve, undefined);
  assert.equal(s.customWords.recieve, undefined);
  // 이미 있는 단어로 고치면 뜻을 합치고 한 번만 남긴다
  const m = editWord(s, 't', 'receive', { en: 'river', ko: ['하천'] });
  assert.equal(m.merged, true);
  assert.deepEqual(s.lists.t.keys, ['river']);
  assert.deepEqual(s.customWords.river.ko, ['강', '하천']);
});

test('editWord keeps the old word when another list still uses it, and never moves basic progress', async () => {
  const { editWord } = await import('../js/core/words.js');
  const s = createState('2026-12-20');
  s.lists.a = { id: 'a', name: 'a', keys: [] }; s.lists.b = { id: 'b', name: 'b', keys: [] };
  addWordsToList(s, 'a', [{ en: 'colour', ko: ['색'] }], new Map());
  addWordsToList(s, 'b', [{ en: 'colour', ko: ['색'] }], new Map());
  s.progress.colour = { status: 'learning', right: 1 };
  editWord(s, 'a', 'colour', { en: 'color', ko: ['색'] });
  assert.deepEqual([s.lists.a.keys, s.lists.b.keys], [['color'], ['colour']]);
  assert.ok(s.customWords.colour && s.progress.colour);
  const idx = new Map([['apple', { key: 'apple', en: 'apple', ko: ['사과'], ex: 'An apple.', stage: 'e5' }]]);
  s.lists.fav.keys = ['apple'];
  s.progress.apple = { status: 'learning', right: 5 };
  editWord(s, 'fav', 'apple', { en: 'apples', ko: ['사과들'] }, idx);
  assert.equal(s.progress.apple.right, 5);
  assert.equal(s.customWords.apples.ex, 'An apple.');
});
