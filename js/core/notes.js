// 오답 노트: 문법(조동사·의문사·전치사)과 상황 말하기에서 마지막에 틀린 문장. 다시 맞히면 노트에서 빠진다
import { GRAMMAR_SETS } from './grammar-sets.js';
import { SITUATIONS } from './talk.js';
import { TURNS } from './scenes.js';

// [{ id, label, game(다시 풀 게임), notes: 틀린 문장만 다시 풀 수 있는지, items: [{ key, ex, exKo, answer?, meaning?, tip? }] }]
export function wrongNotes(state) {
  const groups = GRAMMAR_SETS.map(g => ({ id: g.set.name, label: g.set.label, game: g.quiz, notes: true, items: g.set.missed(state) }));
  groups.push({ id: 'talk', label: '상황 말하기', game: 'W', notes: false, items: SITUATIONS.filter(s => state.stats.talk?.[s.key]?.missed).map(s => ({ ...s, meaning: s.name, situation: s.ask })) });
  groups.push({ id: 'scene', label: '회화 역할극', game: 'RP', notes: false, items: TURNS.filter(t => state.stats.scenes?.[t.key]?.missed).map(t => ({ ...t, situation: `${t.role}: ${t.theirs}` })) });
  return groups.filter(g => g.items.length);
}

export const wrongNoteCount = state => wrongNotes(state).reduce((n, g) => n + g.items.length, 0);
