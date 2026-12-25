// RP 회화 역할극 — 상황을 고르고, 우리말로 적힌 내 대사를 영어로 말하며 대화를 이어 간다. 정답은 여러 개
import { h } from './kit.js';
import { makeSpeakGame } from './speak-core.js';
import { turnsOf } from '../core/scenes.js';

const play = makeSpeakGame({ id: 'RP', mode: 'scene' });
const LEVEL = ['🤪 엉뚱한 상상', '쉬움', '보통', '도전'];

export default {
  id: 'RP',
  mount(el, round, ctx, done) {
    if (round.again) return play.mount(el, round, ctx, done); // 다시 말하기: 여러 상황에서 모은 대사를 바로
    let stop = null;
    const start = id => {
      round.words = turnsOf(id); // 결과 화면도 고른 상황의 대사로 보여 준다
      el.replaceChildren();
      stop = play.mount(el, round, ctx, done);
    };
    const first = round.words[0].scene, best = round.scenes.find(s => s.id === first);
    const card = s => h('button', { class: `sc-card${s.tries && s.done === s.total ? ' clear' : ''}`, onclick: () => start(s.id) },
      h('span', { class: 'sc-emoji', 'aria-hidden': 'true' }, s.emoji), h('b', {}, s.name),
      h('small', {}, s.done === s.total ? '✔ 완료' : s.tries ? `${s.done} / ${s.total}` : '새 대화'));
    el.append(
      h('div', { class: 'topbar' }, h('button', { class: 'back', 'aria-label': '그만하기', onclick: () => ctx.leave('다음에 또 이야기하자!') }, '✕'), h('b', { class: 'grow' }, '어디에서 이야기할까?')),
      h('button', { class: 'sc-pick', onclick: () => start(first) }, h('span', { class: 'sc-emoji', 'aria-hidden': 'true' }, best.emoji), h('span', {}, h('small', {}, '추천'), h('b', {}, best.name))),
      ...LEVEL.flatMap((name, n) => [h('h3', { class: 'sc-level' }, name), h('div', { class: 'sc-grid' }, round.scenes.filter(s => (s.fun ? 0 : s.level) === n).map(card))]));
    return () => stop?.();
  },
};
