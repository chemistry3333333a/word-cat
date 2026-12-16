// Q 문장 만들기 — 문장을 듣고 단어 조각을 순서대로 눌러 완성하기
// 우리말 해석이 길잡이로 보인다. 조각을 다 놓으면 바로 채점, 틀리면 정답 문장을 보여 준다.
import { h, topBar, feedback, recorder, listenControls } from './kit.js';
import { sentenceTokens, buildTiles, checkOrder } from '../core/choices.js';

export default {
  id: 'Q',
  mount(el, round, ctx, done) {
    const rec = recorder('Q');
    const words = round.words;
    const n = words.length;
    let i = 0, alive = true;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
    const bar = topBar(ctx, { right: `1/${n}` });
    const body = h('div', { class: 'qz-body' });
    el.append(bar.el, body);

    function show() {
      if (!alive) return;
      if (i >= n) { bar.setProgress(1); done(rec.result()); return; }
      bar.setProgress(i / n);
      bar.setRight(`${i + 1}/${n}`);
      const w = words[i];
      const tokens = sentenceTokens(w.ex);
      const tiles = buildTiles(tokens, ctx.rng).map((text, id) => ({ id, text, placed: false }));
      const picked = [];
      const ctl = listenControls(ctx, w.ex);
      let locked = false;

      const answerRow = h('div', { class: 'lb-answer' });
      const poolRow = h('div', { class: 'lb-pool' });
      const resetBtn = h('button', { class: 'btn btn-small', onclick: () => { if (locked) return; picked.length = 0; tiles.forEach(t => (t.placed = false)); draw(); } }, '↩️ 다시');

      function draw() {
        answerRow.replaceChildren(...(picked.length
          ? picked.map((t, k) => h('button', { class: 'btn lb-tile in', onclick: () => unplace(k) }, t.text))
          : [h('span', { class: 'lb-placeholder' }, '여기에 단어를 순서대로 놓아 봐')]));
        poolRow.replaceChildren(...tiles.map(t => h('button', {
          class: `btn lb-tile${t.placed ? ' used' : ''}`, disabled: t.placed, onclick: () => place(t),
        }, t.text)));
      }
      function place(t) {
        if (locked || t.placed) return;
        t.placed = true;
        picked.push(t);
        ctx.sfx.play('tap');
        draw();
        if (picked.length === tiles.length) check();
      }
      function unplace(k) {
        if (locked) return;
        const [t] = picked.splice(k, 1);
        t.placed = false;
        draw();
      }

      async function check() {
        locked = true;
        const ok = checkOrder(picked.map(t => t.text), tokens);
        [...answerRow.children].forEach((b, k) => b.classList.add(picked[k].text === tokens[k] ? 'is-ok' : 'is-bad'));
        rec.answer(w.key, ok);
        if (!ok) answerRow.after(h('div', { class: 'ls-text lb-correct' }, `정답: ${w.ex}`));
        ctx.say(w.ex);
        await feedback(ctx, ok, w.ex, { ms: ok ? 1800 : 2600 });
        if (!alive) return;
        i += 1;
        show();
      }

      body.replaceChildren(
        h('div', { class: 'qz-prompt ls-prompt' },
          h('div', { class: 'q-sub' }, '잘 듣고 문장을 만들어 봐!'),
          ctl.big,
          h('div', { class: 'row ls-tools' }, ctl.slow, resetBtn),
          h('div', { class: 'lb-ko' }, `💬 ${w.exKo}`)),
        answerRow,
        poolRow);
      draw();
      later(() => ctl.play(0.9), 250);
    }

    show();
    return () => { alive = false; timers.forEach(clearTimeout); ctx.stopSpeaking(); };
  },
};
