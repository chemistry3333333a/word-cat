// 문법 게임 묶음: 시제(QT, BT), 조동사(X, Y), 의문사(QW, BW), 전치사(QP, BP)
import { MODAL } from './modal.js';
import { makeGrammar } from './grammar.js';
import { WH, WH_WRONG, WH_DECOYS } from './wh-data.js';
import { PREPS, PREP_WRONG, PREP_DECOYS } from './prep-data.js';
import { TENSES, TENSE_DECOYS } from './tense-data.js';

export const WH_SET = makeGrammar({ name: 'wh', label: '의문사', topics: WH, wrong: WH_WRONG, decoys: WH_DECOYS });
export const PREP_SET = makeGrammar({ name: 'prep', label: '전치사', topics: PREPS, wrong: PREP_WRONG, decoys: PREP_DECOYS });
// 시제: 문장마다 동사가 달라서 틀린 보기도 문장마다 따로(tense-data.js)
export const TENSE_SET = makeGrammar({ name: 'tense', label: '시제', topics: TENSES, wrong: { statement: [], question: [] }, decoys: TENSE_DECOYS });

// 게임 id → { set, kind: quiz|build }
export const GRAMMAR_GAMES = {
  X: { set: MODAL, kind: 'quiz' }, Y: { set: MODAL, kind: 'build' },
  QW: { set: WH_SET, kind: 'quiz' }, BW: { set: WH_SET, kind: 'build' },
  QP: { set: PREP_SET, kind: 'quiz' }, BP: { set: PREP_SET, kind: 'build' },
  QT: { set: TENSE_SET, kind: 'quiz' }, BT: { set: TENSE_SET, kind: 'build' },
};

// 문법 보스전: 묶음마다 10문제, 하트 3개
export const GRAMMAR_BOSSES = { XB: MODAL, WB: WH_SET, PB: PREP_SET, TB: TENSE_SET };
export const BOSS_QUESTIONS = 10, BOSS_HEARTS = 3;

// 문법 지도에 나오는 순서와 각 묶음의 게임
export const GRAMMAR_SETS = [
  { set: TENSE_SET, quiz: 'QT', build: 'BT', boss: 'TB' },
  { set: MODAL, quiz: 'X', build: 'Y', boss: 'XB' },
  { set: WH_SET, quiz: 'QW', build: 'BW', boss: 'WB' },
  { set: PREP_SET, quiz: 'QP', build: 'BP', boss: 'PB' },
];

// 보스를 이긴 횟수: stats.grammarBoss[게임 id]
export function recordGrammarBoss(state, gameId) {
  const all = (state.stats.grammarBoss ||= {});
  all[gameId] = (all[gameId] || 0) + 1;
}
export const grammarBossWins = (state, gameId) => state.stats.grammarBoss?.[gameId] || 0;

// 틀린 답에 맞춘 냥이 한마디(문법 퀴즈·보스전)
const SET_OF = { X: MODAL, QW: WH_SET, QP: PREP_SET, QT: TENSE_SET, ...GRAMMAR_BOSSES };
export const grammarMixUp = (gameId, q, picked) => SET_OF[gameId]?.mixUp(q, picked) || '';
// 오답 노트에서 '다시 풀기': 그 묶음에서 틀린 문장만으로 퀴즈
export const grammarNotesRound = (gameId, state, n, rng) => SET_OF[gameId]?.notesRound(state, n, rng) || null;

// 부모님 기록: 모든 묶음을 통틀어 가장 많이 틀리는 뜻
export const weakGrammar = (state, n = 5) => GRAMMAR_SETS.flatMap(g => g.set.weak(state)).sort((a, b) => a.rate - b.rate || b.wrong - a.wrong).slice(0, n);
