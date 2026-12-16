// 게임 id → 모듈 로더
export const GAME_MODULES = {
  E: () => import('./learn-flash.js'),
  K: () => import('./learn-swipe.js'),
  A: () => import('./quiz-meaning.js'),
  H: () => import('./quiz-blank.js'),
  L: () => import('./quiz-picture.js'),
  N: () => import('./quiz-sort.js'),
  B: () => import('./speed-match.js'),
  D: () => import('./speed-ox.js'),
  J: () => import('./speed-swipe.js'),
  G: () => import('./speed-fall.js'),
  C: () => import('./spell-tiles.js'),
  F: () => import('./spell-dictation.js'),
  M: () => import('./spell-search.js'),
  O: () => import('./listen-sentence.js'),
  I: () => import('./boss.js'),
};
