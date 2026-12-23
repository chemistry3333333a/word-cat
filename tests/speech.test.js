import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { speechWords, judgeSpeech, bestAttempt } from '../js/core/speech.js';
import { listenOnce } from '../js/ui/stt.js';

const APPLE = { ex: 'I ate an apple for lunch.', en: 'apple' };
const judge = (heard, w = APPLE, strict = false) => judgeSpeech(heard, w.ex, w.en, { strict });

test('spoken text is compared without case, punctuation, contractions or number form', () => {
  assert.deepEqual(speechWords("Let's go, it's 7!"), speechWords('let us go it is seven'));
  assert.deepEqual(speechWords("I can't"), speechWords('i cannot'));
  assert.deepEqual(speechWords("They won’t"), speechWords('they will not'));
  assert.deepEqual(speechWords("mom's bag"), ['moms', 'bag']);
});
test('words that sound the same are not mistakes', () => {
  assert.equal(judge('eye eight an apple four lunch', APPLE, true).ok, false); // eye는 I로 봐주지 않는다
  assert.equal(judge('I eight an apple four lunch', APPLE, true).ok, true);
  assert.equal(judge('I like the see', { ex: 'I like the sea.', en: 'sea' }, true).ok, true);
});
test('compound words may be heard joined or split', () => {
  assert.equal(judge('I like icecream', { ex: 'I like ice cream.', en: 'ice cream' }, true).ok, true);
  assert.equal(judge('we met at the play ground', { ex: 'We met at the playground.', en: 'playground' }, true).ok, true);
});
test('lenient: 80% of the words and the key word', () => {
  assert.equal(judge('I ate an apple for lunch').ok, true);
  const one = judge('I ate apple for lunch');
  assert.equal(one.ok, true);
  assert.deepEqual(one.words.filter(w => !w.ok).map(w => w.text), ['an']);
  assert.equal(judge('I ate apple lunch').ok, false);
  const noKey = judge('I ate an orange for lunch');
  assert.equal(noKey.ok, false);
  assert.deepEqual(noKey.words.filter(w => w.key).map(w => w.text), ['apple']);
});
test('strict: every word in order and nothing extra, fillers aside', () => {
  assert.equal(judge('um I ate an apple for lunch', APPLE, true).ok, true);
  assert.equal(judge('I ate apple for lunch', APPLE, true).ok, false);
  assert.equal(judge('I ate for lunch an apple', APPLE, true).ok, false);
  const extra = judge('I ate an apple banana for lunch', APPLE, true);
  assert.equal(extra.ok, false);
  assert.deepEqual(extra.heard.filter(w => !w.ok).map(w => w.text), ['banana']);
});
test('heard words are shown as they were heard, not in their scoring form', () => {
  assert.deepEqual(judge('two red pears', { ex: 'I ate a pear.', en: 'pear' }, true).heard.map(w => w.text), ['two', 'red', 'pears']);
});
test('key word is found inside phrases and inflected forms', () => {
  assert.deepEqual(judge('', { ex: 'Please look after my dog.', en: 'look after' }).words.filter(w => w.key).map(w => w.text), ['look', 'after']);
  assert.deepEqual(judge('', { ex: 'He seldom watches TV.', en: 'watch' }).words.filter(w => w.key).map(w => w.text), ['watches']);
});
test('the best of several guesses counts; silence is never a pass', () => {
  assert.equal(bestAttempt(['I hate an app', 'I ate an apple for lunch'], APPLE.ex, APPLE.en).ok, true);
  assert.equal(judge('').ok, false);
});

test('every built-in sentence passes when said as written', () => {
  for (const f of ['e5', 'e6', 'm1', 'm2', 'm3']) for (const w of JSON.parse(readFileSync(`data/words-${f}.json`, 'utf8'))) {
    if (!w.ex) continue;
    assert.ok(judgeSpeech(w.ex, w.ex, w.en, { strict: true }).ok, w.ex);
  }
});

// 가짜 음성 인식기
function fake(run) {
  return class { start() { this.onstart?.(); run(this); } stop() { this.onend?.(); } abort() { this.onerror?.({ error: 'aborted' }); this.onend?.(); } };
}
const result = (final, ...texts) => ({ results: [Object.assign(texts.map(transcript => ({ transcript })), { isFinal: final })] });
test('listenOnce returns every guess, and the last partial text if no final came', async () => {
  assert.deepEqual(await listenOnce({ Recognition: fake(r => { r.onresult(result(true, 'a b', 'a c')); r.onend(); }) }).result, { status: 'ok', texts: ['a b', 'a c'] });
  assert.deepEqual(await listenOnce({ Recognition: fake(r => { r.onresult(result(false, 'half')); r.onend(); }) }).result, { status: 'ok', texts: ['half'] });
});
test('listenOnce tells silence, a blocked mic and no network apart', async () => {
  const err = async error => (await listenOnce({ Recognition: fake(r => { r.onerror({ error }); r.onend(); }) }).result).status;
  assert.equal(await err('no-speech'), 'silent');
  assert.equal(await err('not-allowed'), 'denied');
  assert.equal(await err('network'), 'network');
  assert.equal(await err('audio-capture'), 'denied');
  assert.equal((await listenOnce({ Recognition: fake(r => r.onend()) }).result).status, 'silent');
  assert.equal((await listenOnce({ Recognition: class { start() { throw new Error('busy'); } } }).result).status, 'error');
  const l = listenOnce({ Recognition: fake(() => {}) }); l.abort();
  assert.equal((await l.result).status, 'aborted');
});
