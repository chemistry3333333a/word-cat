// 문법 게임 묶음: 조동사(X, Y), 의문사(QW, BW), 전치사(QP, BP)
import { MODAL } from './modal.js';
import { makeGrammar } from './grammar.js';
import { WH, WH_WRONG, WH_DECOYS } from './wh-data.js';
import { PREPS, PREP_WRONG, PREP_DECOYS } from './prep-data.js';

export const WH_SET = makeGrammar({ name: 'wh', label: '의문사', topics: WH, wrong: WH_WRONG, decoys: WH_DECOYS });
export const PREP_SET = makeGrammar({ name: 'prep', label: '전치사', topics: PREPS, wrong: PREP_WRONG, decoys: PREP_DECOYS });

// 게임 id → { set, kind: quiz|build }
export const GRAMMAR_GAMES = {
  X: { set: MODAL, kind: 'quiz' }, Y: { set: MODAL, kind: 'build' },
  QW: { set: WH_SET, kind: 'quiz' }, BW: { set: WH_SET, kind: 'build' },
  QP: { set: PREP_SET, kind: 'quiz' }, BP: { set: PREP_SET, kind: 'build' },
};

// 문법 지도에 나오는 순서와 각 묶음의 게임
export const GRAMMAR_SETS = [
  { set: MODAL, quiz: 'X', build: 'Y' },
  { set: WH_SET, quiz: 'QW', build: 'BW' },
  { set: PREP_SET, quiz: 'QP', build: 'BP' },
];

// 부모님 기록: 세 묶음을 통틀어 가장 많이 틀리는 뜻
export const weakGrammar = (state, n = 5) => GRAMMAR_SETS.flatMap(g => g.set.weak(state)).sort((a, b) => a.rate - b.rate || b.wrong - a.wrong).slice(0, n);
