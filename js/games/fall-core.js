// 떨어지는 단어의 규칙(화면 없음): 판 구성, 나올 단어 차례, 버튼에 놓을 말, 점수
import { shuffle } from '../core/choices.js';

// count: 나오는 단어 수, live: 한꺼번에 떠 있는 수, gap: 다음 단어까지(초), secs: 바닥까지 걸리는 시간, face: 떨어지는 말
export const WAVES = [
  { count: 6, live: 2, gap: 2.2, secs: 10, face: 'ko', specials: ['gold'], title: '첫째 판', text: '맞는 영어를 눌러 맞혀 봐!' },
  { count: 7, live: 2, gap: 2, secs: 10, face: 'en', specials: ['gold', 'ice', 'bomb'], title: '둘째 판', text: '이번엔 영어가 떨어져!' },
  { count: 8, live: 3, gap: 1.6, secs: 9.5, face: 'ko', specials: ['gold', 'ice', 'bomb', 'heart'], title: '마지막 판', text: '세 개씩 떨어져! 조심해!' },
];
export const FEVER = 5; // 이만큼 이어 맞히면 점수 2배

const kos = w => (w.ko || []).map(s => s.trim()).filter(Boolean);
export const clash = (a, b) => a.key === b.key || a.en === b.en || kos(a).some(k => kos(b).includes(k));
export const faceOf = (w, face) => (face === 'ko' ? kos(w)[0] || '' : w.en);

export function planBlocks(words, rng = Math.random) {
  if (!words.length) return [];
  const used = new Map(words.map(w => [w, 0])), out = [];
  WAVES.forEach((wave, wi) => {
    const kinds = ['plain', ...shuffle([...wave.specials, ...Array(wave.count - 1 - wave.specials.length).fill('plain')], rng)];
    for (const kind of kinds) {
      const recent = out.slice(-2).map(b => b.word);
      const free = words.filter(w => !recent.includes(w));
      const from = free.length ? free : words;
      const least = Math.min(...from.map(w => used.get(w)));
      const word = shuffle(from.filter(w => used.get(w) === least), rng)[0];
      used.set(word, least + 1);
      out.push({ word, kind, wave: wi });
    }
  });
  return out;
}

// 버튼 4개. 떠 있는 단어의 답은 자리를 지키고, 나머지 자리만 새로 채운다
export function fillSlots(slots, live, pool, face, rng = Math.random) {
  const side = face === 'ko' ? 'en' : 'ko';
  const make = w => ({ key: w.key, label: faceOf(w, side) });
  const out = slots.map(s => (s && live.some(w => w.key === s.key && faceOf(w, side) === s.label) ? s : null));
  const free = shuffle(out.map((s, i) => (s ? -1 : i)).filter(i => i >= 0), rng);
  for (const w of live) if (!out.some(s => s?.key === w.key)) out[free.pop()] = make(w);
  const seen = new Set(out.filter(Boolean).map(s => s.label));
  for (const w of shuffle(pool, rng)) {
    if (!free.length) break;
    const s = make(w);
    if (!s.label || seen.has(s.label) || live.some(l => clash(l, w))) continue;
    seen.add(s.label);
    out[free.pop()] = s;
  }
  return out;
}

export function points(combo, kind = 'plain') {
  return (10 + Math.min(combo - 1, 10)) * (combo >= FEVER ? 2 : 1) * (kind === 'gold' ? 3 : 1);
}

// 잘할수록 다음 단어가 빨리 나온다 (10콤보에서 가장 빠름)
export const gapFor = (wave, combo) => wave.gap * (1 - .04 * Math.min(combo, 10));
