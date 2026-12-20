// 문법 게임 묶음: 조동사(X, Y), 의문사(QW, BW), 전치사(QP, BP)
import { MODAL } from './modal.js';
import { makeGrammar } from './grammar.js';
import { WH, WH_WRONG, WH_DECOYS } from './wh-data.js';
import { PREPS, PREP_WRONG, PREP_DECOYS } from './prep-data.js';

export const WH_SET = makeGrammar({ name: 'wh', topics: WH, wrong: WH_WRONG, decoys: WH_DECOYS });
export const PREP_SET = makeGrammar({ name: 'prep', topics: PREPS, wrong: PREP_WRONG, decoys: PREP_DECOYS });

// 게임 id → { set, kind: quiz|build }
export const GRAMMAR_GAMES = {
  X: { set: MODAL, kind: 'quiz' }, Y: { set: MODAL, kind: 'build' },
  QW: { set: WH_SET, kind: 'quiz' }, BW: { set: WH_SET, kind: 'build' },
  QP: { set: PREP_SET, kind: 'quiz' }, BP: { set: PREP_SET, kind: 'build' },
};
