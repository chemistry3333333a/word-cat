// 문법 보스전(XB 조동사, WB 의문사, PB 전치사) — 문법 퀴즈를 하트 3개로
import { makeGrammarQuiz } from './quiz-grammar.js';

export const makeGrammarBoss = id => makeGrammarQuiz(id, { boss: true });
