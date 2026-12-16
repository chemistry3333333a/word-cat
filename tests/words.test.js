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
