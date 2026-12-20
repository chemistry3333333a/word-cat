// 조동사: 문장을 골라 퀴즈(X)와 문장 만들기(Y) 문제를 만든다(core/grammar.js). 기록은 stats.modal
import { MODALS, STATEMENT_WRONG, QUESTION_WRONG, DECOY_WORDS } from './modal-data.js';
import { makeGrammar } from './grammar.js';

export const MODAL = makeGrammar({ name: 'modal', label: '조동사', topics: MODALS, wrong: { statement: STATEMENT_WRONG, question: QUESTION_WRONG }, decoys: DECOY_WORDS });
export const {
  ITEMS: MODAL_ITEMS, record: recordModals, pick: pickModalItems, fillOptions, meaningOptions,
  questions: modalQuestions, decoys: modalDecoys, buildWords: modalBuildWords,
} = MODAL;
