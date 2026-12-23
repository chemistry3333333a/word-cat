// 게임 공통 순수 도우미: 섞기, 보기, 글자 타일, 단어 찾기, 빈칸, O/X, 철자 채점

export function seededRng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const kos = w => (w.ko || []).map(s => s.trim());

// 보기를 뽑을 단어 더미 크기(같은 품사·비슷한 철자 단어가 충분히 들어오게)
export const POOL_SIZE = 150;

// 틀린 보기가 정답과 얼마나 닮았는지: 같은 품사가 가장 크고, 영어 보기면 철자도 본다. 약간의 무작위로 매번 달라진다
function likeness(answer, w, field, rng) {
  let s = rng() * 1.5;
  if (answer.pos && answer.pos !== 'other' && w.pos === answer.pos) s += 3;
  if (field === 'en') {
    const a = answer.en.toLowerCase(), b = w.en.toLowerCase();
    if (a[0] === b[0]) s += 1;
    if (a.slice(0, 2) === b.slice(0, 2)) s += 0.5;
    if (Math.abs(a.length - b.length) <= 1) s += 0.5;
    if (a.length > 3 && a.slice(-2) === b.slice(-2)) s += 0.5;
  } else {
    // 품사 정보가 없는 내 단어장: 우리말 끝 글자(…하다, …한)가 같으면 닮았다고 본다
    const a = kos(answer)[0] || '', b = kos(w)[0] || '';
    if (a && b && a.at(-1) === b.at(-1)) s += 1;
  }
  return s;
}

// similar(기본): 정답과 닮은 보기를 먼저 → 품사만 보고 찍을 수 없다. false면 아무 단어나(배치고사처럼 난이도를 맞춰 둔 곳)
export function makeChoices(answer, pool, n = 4, field = 'ko', rng = Math.random, { similar = true } = {}) {
  const right = field === 'ko' ? kos(answer)[0] : answer.en;
  const ansKo = new Set(kos(answer));
  const seen = new Set([right]);
  const out = [right];
  let cands = shuffle(pool, rng);
  if (similar) cands = cands.map(w => ({ w, s: likeness(answer, w, field, rng) })).sort((a, b) => b.s - a.s).map(x => x.w);
  for (const w of cands) {
    if (out.length >= n) break;
    if (w.key === answer.key || w.en === answer.en) continue;
    if (kos(w).some(k => ansKo.has(k))) continue;
    const v = field === 'ko' ? kos(w)[0] : w.en;
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return shuffle(out, rng);
}

// 그림 맞히기: 같은 그림을 쓰는 단어는 답이 둘로 보이니 보기에서 뺀다
export const otherPictures = (answer, pool) => pool.filter(w => !w.emoji || w.emoji !== answer.emoji);

const ALPHA = 'abcdefghijklmnopqrstuvwxyz';

export function letterTiles(en, extra = 3, rng = Math.random) {
  const letters = en.toLowerCase().replace(/[^a-z]/g, '').split('');
  for (let i = 0; i < extra; i++) letters.push(ALPHA[Math.floor(rng() * 26)]);
  return shuffle(letters, rng);
}

export function wordSearch(words, size = 6, rng = Math.random) {
  const grid = Array.from({ length: size }, () => Array(size).fill(null));
  const placed = [];
  for (const raw of words) {
    const w = raw.toUpperCase().replace(/[^A-Z]/g, '');
    if (!w || w.length > size) continue;
    for (let attempt = 0; attempt < 80; attempt++) {
      const horiz = rng() < 0.5;
      const r0 = Math.floor(rng() * (horiz ? size : size - w.length + 1));
      const c0 = Math.floor(rng() * (horiz ? size - w.length + 1 : size));
      const cells = [...w].map((_, i) => (horiz ? [r0, c0 + i] : [r0 + i, c0]));
      if (cells.every(([r, c], i) => grid[r][c] === null || grid[r][c] === w[i])) {
        cells.forEach(([r, c], i) => (grid[r][c] = w[i]));
        placed.push({ en: raw, cells });
        break;
      }
    }
  }
  for (const row of grid) for (let c = 0; c < size; c++) if (row[c] === null) row[c] = ALPHA[Math.floor(rng() * 26)].toUpperCase();
  return { grid, placed };
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function blankSentence(ex, en) {
  if (!ex || !en) return null;
  const m = new RegExp(`\\b${esc(en.trim()).replace(/\s+/g, '\\s+')}\\b`, 'i').exec(ex);
  if (!m) return null;
  return { before: ex.slice(0, m.index), after: ex.slice(m.index + m[0].length) };
}

export function oxQuestions(words, pool, count, rng = Math.random) {
  const out = [];
  if (!words.length) return out;
  for (let i = 0; i < count; i++) {
    const word = words[i % words.length];
    let isTrue = rng() < 0.5;
    let shownKo = kos(word)[0];
    if (!isTrue) {
      const own = new Set(kos(word));
      const other = shuffle(pool, rng).find(w => w.key !== word.key && kos(w)[0] && !own.has(kos(w)[0]));
      if (other) shownKo = kos(other)[0];
      else isTrue = true;
    }
    out.push({ word, shownKo, isTrue });
  }
  return out;
}

const norm = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
export function checkSpelling(input, en) {
  return norm(input) === norm(en);
}

// 듣기: 정답 문장 해석(exKo) + 다른 단어 예문 해석 보기
export function sentenceChoices(answer, pool, n = 4, rng = Math.random) {
  const right = (answer.exKo || '').trim();
  const seen = new Set([right]);
  const out = [right];
  for (const w of shuffle(pool, rng)) {
    if (out.length >= n) break;
    const v = (w.exKo || '').trim();
    if (!v || seen.has(v) || w.key === answer.key) continue;
    seen.add(v);
    out.push(v);
  }
  return shuffle(out, rng);
}

// 듣기: 들린 단어 — 정답 + 문장에 나오지 않는 다른 단어 보기
export function heardChoices(answer, pool, n = 4, rng = Math.random) {
  const ex = (answer.ex || '').toLowerCase();
  const inSentence = en => new RegExp(`\\b${esc(en.toLowerCase())}\\b`).test(ex);
  const seen = new Set([answer.en.toLowerCase()]);
  const out = [answer.en];
  for (const w of shuffle(pool, rng)) {
    if (out.length >= n) break;
    const v = (w.en || '').trim();
    if (!v || seen.has(v.toLowerCase()) || inSentence(v)) continue;
    seen.add(v.toLowerCase());
    out.push(v);
  }
  return shuffle(out, rng);
}

// 문장 만들기: 단어 조각(앞뒤 문장부호 제거, 아포스트로피는 유지)
export function sentenceTokens(ex) {
  return (ex || '').split(/\s+/).map(t => t.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '')).filter(Boolean);
}

export function buildTiles(tokens, rng = Math.random) {
  if (tokens.length < 2 || new Set(tokens).size < 2) return [...tokens];
  for (let i = 0; i < 10; i++) {
    const s = shuffle(tokens, rng);
    if (!checkOrder(s, tokens)) return s;
  }
  return [...tokens].reverse();
}

export function checkOrder(picked, tokens) {
  return picked.length === tokens.length && picked.every((t, i) => t === tokens[i]);
}

// 문장 만들기(어려움): 문장에 없는 한 단어짜리 헷갈리는 조각
export function decoyWords(tokens, pool, n = 2, rng = Math.random) {
  const have = new Set(tokens.map(t => t.toLowerCase()));
  const out = [];
  for (const w of shuffle(pool, rng)) {
    if (out.length >= n) break;
    const v = (w.en || '').trim();
    if (!/^[A-Za-z']+$/.test(v) || have.has(v.toLowerCase())) continue;
    have.add(v.toLowerCase());
    out.push(v);
  }
  return out;
}
