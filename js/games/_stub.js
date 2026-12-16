// 아직 만들지 않은 게임 자리표시. 각 게임 파일이 완성되면 사용하지 않는다.
import { h, recorder } from './kit.js';
export function makeStub(id) {
  return {
    id,
    mount(el, round, ctx, done) {
      const rec = recorder(id);
      el.append(h('div', { class: 'game' }, h('h2', {}, `게임 ${id} 준비 중`),
        h('button', { class: 'btn btn-primary', onclick: () => { round.words.forEach(w => rec.answer(w.key, true)); done(rec.result()); } }, '모두 맞힘으로 끝내기')));
      return () => {};
    },
  };
}
