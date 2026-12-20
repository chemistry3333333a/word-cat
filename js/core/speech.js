// 말하기 채점: 음성 인식이 알아들은 글을 정답 문장과 견준다
import { sentenceTokens } from './choices.js';

const PASS = 0.8;
const FILLER = new Set(['um', 'uh', 'er', 'hmm', 'ah']);
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
// 소리가 같거나 표기만 다른 말은 첫 낱말로 통일한다
const SAME = new Map([
  'to two too', 'for four', 'ate eight', 'one won', 'sea see', 'son sun', 'right write', 'no know', 'meet meat', 'week weak', 'hear here',
  'buy by bye', 'flower flour', 'whole hole', 'new knew', 'red read', 'where wear', 'blue blew', 'our hour', 'sent cent scent', 'tail tale',
  'pair pear', 'sale sail', 'plane plain', 'peace piece', 'mail male', 'their there', 'wait weight', 'way weigh', 'road rode', 'wood would',
  'night knight', 'nose knows', 'be bee', 'deer dear', 'break brake', 'steel steal', 'threw through', 'color colour', 'gray grey', 'ok okay', 'favorite favourite',
].flatMap(g => { const [first, ...rest] = g.split(' '); return rest.map(w => [w, first]); }));

const numberWord = n => (n < 20 ? ONES[n] : n < 100 ? [TENS[Math.floor(n / 10)], n % 10 ? ONES[n % 10] : ''].join(' ').trim() : String(n));

const same = w => SAME.get(w) || w;
export const speechWords = text => plainWords(text).map(same);

function plainWords(text) {
  return String(text || '').toLowerCase().replace(/[‘’]/g, "'")
    .replace(/\b(\d{1,2}):00\b/g, "$1 o'clock")
    .replace(/\d+/g, d => numberWord(Number(d)))
    .replace(/\bcannot\b/g, 'can not').replace(/\bcan't\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not')
    .replace(/\blet's\b/g, 'let us')
    .replace(/\b(it|he|she|that|there|here|what|who|where|how)'s\b/g, '$1 is')
    .replace(/\bgonna\b/g, 'going to').replace(/'d better\b/g, ' had better')
    .replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/'d\b/g, ' would')
    .replace(/'/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ')
    .filter(w => w && !FILLER.has(w));
}

// ice cream ↔ icecream처럼 붙이거나 띄어 적힌 말을 정답 쪽 모양에 맞춘다
function fitCompounds(heard, target) {
  const single = new Set(target), joined = new Map();
  for (let i = 1; i < target.length; i++) joined.set(target[i - 1] + target[i], [target[i - 1], target[i]]);
  const out = [];
  for (let i = 0; i < heard.length; i++) {
    const pair = i + 1 < heard.length ? heard[i] + heard[i + 1] : '';
    if (single.has(pair)) { out.push(pair); i += 1; }
    else if (!single.has(heard[i]) && joined.has(heard[i])) out.push(...joined.get(heard[i]));
    else out.push(heard[i]);
  }
  return out;
}

// 순서를 지키며 가장 많이 겹치는 짝(최장 공통 부분열)
function align(a, b) {
  const len = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  const inA = new Set(), inB = new Set();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { inA.add(i++); inB.add(j++); } else if (len[i + 1][j] >= len[i][j + 1]) i += 1; else j += 1;
  }
  return [inA, inB];
}

// 문장에서 핵심 단어가 있는 자리(정답 낱말 번호). 꼴이 바뀌었으면(watch → watches) 앞부분으로 찾는다
function keySpots(target, en) {
  const key = speechWords(en);
  if (!key.length) return new Set();
  const at = target.findIndex((_, i) => key.every((k, j) => target[i + j] === k));
  if (at >= 0) return new Set(key.map((_, j) => at + j));
  const near = target.findIndex(t => t.startsWith(key[0]));
  return new Set(near >= 0 ? [near] : []);
}

// words: 정답 문장의 낱말 [{text, ok, key}], heard: 알아들은 낱말 [{text, ok}]
// strict면 빠짐없이·순서대로·군말 없이, 아니면 80% 이상 + 핵심 단어
export function judgeSpeech(said, ex, en, { strict = false } = {}) {
  const texts = sentenceTokens(ex), owner = [], target = [];
  texts.forEach((t, i) => plainWords(t).forEach(w => { target.push(w); owner.push(i); }));
  const heard = fitCompounds(plainWords(said), target);
  const sounds = target.map(same);
  const [hit, used] = align(sounds, heard.map(same));
  const keys = new Set([...keySpots(sounds, en)].map(i => owner[i]));
  const missed = new Set(owner.filter((_, i) => !hit.has(i)));
  const words = texts.map((text, i) => ({ text, ok: !missed.has(i), key: keys.has(i) }));
  const ratio = words.length ? words.filter(w => w.ok).length / words.length : 0;
  const ok = heard.length > 0 && (strict ? hit.size === target.length && used.size === heard.length : ratio >= PASS && words.every(w => w.ok || !w.key));
  return { ok, ratio, words, heard: heard.map((text, i) => ({ text, ok: used.has(i) })) };
}

const better = (a, b) => (b.ok > a.ok || (b.ok === a.ok && b.ratio > a.ratio) ? b : a);

// 음성 인식이 내놓은 여러 후보 가운데 가장 잘 맞는 것
export function bestAttempt(texts, ex, en, opts) {
  return texts.map(t => judgeSpeech(t, ex, en, opts)).reduce(better);
}

// 정답이 여럿일 때(상황 말하기). answers: [{ex, frame}] — frame(핵심 표현)이 꼭 들어가야 하고, 없던 not이 붙으면 뜻이 뒤집히므로 틀린 것이다
export function bestAnswer(texts, answers) {
  return answers.map(({ ex, frame }) => texts.map(t => {
    const got = judgeSpeech(t, ex, frame);
    return got.heard.some(w => w.text === 'not' && !w.ok) ? { ...got, ok: false } : got;
  }).reduce(better)).reduce(better);
}
