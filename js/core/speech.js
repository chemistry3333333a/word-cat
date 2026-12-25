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
  'night knight', 'nose knows', 'be bee', 'deer dear', 'break brake', 'steel steal', 'threw through', 'color colour', 'gray grey', 'ok okay', 'favorite favourite', 'clothes close',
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
    .replace(/\bgonna\b/g, 'going to').replace(/\bwanna\b/g, 'want to').replace(/'d better\b/g, ' had better')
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

// 회화(정답이 여럿): 뜻을 이루는 낱말은 모두 있어야 하고, 관사·전치사 같은 작은 말은 조금 빠져도 된다. 예의상 붙인 말은 넘어간다
const LOOSE = new Set('a an the some of to for at in on is are am be do does it this that there and so very really just too'.split(' '));
const POLITE = new Set('please hi hello hey yes oh well'.split(' '));
const EXTRA = new Set('yeah yep sure ok okay good great thank thanks you sir maam now here then also oclock pm am think'.split(' '));
const REVERSE = new Set(['not', 'no', 'never', ...ONES.filter(w => w !== 'one'), ...TENS.filter(Boolean)]); // 더 말하면 뜻이 달라지는 말

// 정답 낱말마다 must(꼭)·loose(빠져도 조금은 괜찮음)·soft(없어도 됨)
function roles(words) {
  const role = words.map((w, i) => (POLITE.has(w) || w === 'excuse' || (w === 'me' && words[i - 1] === 'excuse') ? 'soft' : LOOSE.has(w) ? 'loose' : 'must'));
  return role.includes('must') ? role : role.map(r => (r === 'soft' ? 'must' : r));
}
const HELPERS = new Set('i you we can could would will should do does my your me us not let have like'.split(' '));
// 힌트로 보여 줄 낱말
export const phraseKeys = ex => {
  const words = sentenceTokens(ex).map(t => t.replace(/[.,!?]+$/, '')), plain = words.map(w => plainWords(w)), role = roles(plain.flat());
  let at = 0;
  const keep = words.filter((_, i) => { const mine = plain[i].map(w => [w, role[at++]]); return mine.some(([w, r]) => r === 'must' && !HELPERS.has(w)); });
  return keep.length ? keep : words;
};

function judgePhrase(said, ex) {
  const texts = sentenceTokens(ex), owner = [], target = [];
  texts.forEach((t, i) => plainWords(t).forEach(w => { target.push(w); owner.push(i); }));
  const sounds = target.map(same), known = new Set(sounds);
  // 끝의 s는 잘 안 들린다: ticket ↔ tickets
  const near = w => (known.has(w) || w.length < 3 ? w : known.has(`${w}s`) ? `${w}s` : w.endsWith('s') && known.has(w.slice(0, -1)) ? w.slice(0, -1) : w);
  const heard = fitCompounds(plainWords(said), target);
  const [hit, used] = align(sounds, heard.map(w => near(same(w)))), role = roles(target);
  const lost = target.map((_, i) => i).filter(i => !hit.has(i));
  const extra = heard.filter((w, i) => !used.has(i) && !(w === 'excuse' || (w === 'me' && heard[i - 1] === 'excuse')));
  const odd = extra.filter(w => !LOOSE.has(w) && !POLITE.has(w) && !EXTRA.has(w));
  // Yes, I was처럼 내용 낱말이 없는 정답에는 다른 낱말이 끼면 뜻이 달라진다
  const meaty = target.some((w, i) => role[i] === 'must' && !HELPERS.has(w) && !['yes', 'no', 'not', 'was', 'were'].includes(w));
  const ok = heard.length > 0 && !lost.some(i => role[i] === 'must') && lost.filter(i => role[i] === 'loose').length <= (target.length > 6 ? 2 : 1)
    && odd.length <= (meaty ? 1 : 0) && !extra.some(w => REVERSE.has(w));
  const missed = new Set(lost.map(i => owner[i]));
  return { ok, ex, ratio: target.length ? hit.size / Math.max(target.length, heard.length) : 0, words: texts.map((text, i) => ({ text, ok: !missed.has(i) })), heard: heard.map((text, i) => ({ text, ok: used.has(i) })) };
}

// 알아들은 후보들과 정답들 가운데 가장 잘 맞는 짝
export const bestPhrase = (texts, answers) => answers.flatMap(ex => texts.map(t => ({ ...judgePhrase(t, ex), said: t }))).reduce(better);
