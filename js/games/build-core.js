// 문장 만들기 공통 화면 — 단어 조각을 순서대로 눌러 문장 완성
//   listen:   true면 문장을 먼저 들려준다(Q). false면 우리말 해석만 보고 만든다(R, S).
//   preplace: 첫 조각을 미리 놓아 준다(쉬움).
//   decoys:   문장에 없는 헷갈리는 조각 수(어려움).
// 놓은 조각 수가 문장 길이와 같아지면 바로 채점. 틀리면 틀린 자리 표시 + 정답 문장.
import { h, topBar, feedback, recorder, listenControls } from './kit.js';
import { sentenceTokens, buildTiles, checkOrder, decoyWords, shuffle } from '../core/choices.js';

export function makeBuildGame({ id, listen = false, preplace = false, decoys = 0 }) {
  return {
    id,
    mount(el, round, ctx, done) {
      const rec = recorder(id);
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
        const extra = decoys ? decoyWords(tokens, round.pool, decoys, ctx.rng) : [];
        const fixed = preplace ? 1 : 0; // 미리 놓은 조각 수(되돌릴 수 없음)
        const rest = buildTiles(tokens.slice(fixed), ctx.rng);
        const tiles = shuffle(rest.concat(extra), ctx.rng).map((text, k) => ({ id: k, text, placed: false }));
        const picked = tokens.slice(0, fixed).map(text => ({ text, fixed: true }));
        let locked = false;

        const answerRow = h('div', { class: 'lb-answer' });
        const poolRow = h('div', { class: 'lb-pool' });
        const resetBtn = h('button', {
          class: 'btn btn-small', onclick: () => {
            if (locked) return;
            picked.splice(fixed);
            tiles.forEach(t => (t.placed = false));
            draw();
          },
        }, '↩️ 다시');

        function draw() {
          answerRow.replaceChildren(...(picked.length
            ? picked.map((t, k) => h('button', { class: `btn lb-tile in${t.fixed ? ' fixed' : ''}`, onclick: () => unplace(k) }, t.text))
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
          if (picked.length === tokens.length) check();
        }
        function unplace(k) {
          if (locked || picked[k].fixed) return;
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

        const head = [];
        if (listen) {
          const ctl = listenControls(ctx, w.ex);
          head.push(h('div', { class: 'q-sub' }, '잘 듣고 문장을 만들어 봐!'), ctl.big, h('div', { class: 'row ls-tools' }, ctl.slow, resetBtn));
          later(() => ctl.play(0.9), 250);
        } else {
          head.push(
            h('div', { class: 'q-sub' }, decoys ? '필요 없는 조각도 섞여 있어! 알맞은 조각만 골라 봐' : '우리말에 맞게 영어 문장을 만들어 봐!'),
            h('div', { class: 'lb-ko big' }, w.exKo),
            h('div', { class: 'row ls-tools' }, resetBtn));
        }
        body.replaceChildren(
          h('div', { class: 'qz-prompt ls-prompt' }, ...head, listen ? h('div', { class: 'lb-ko' }, `💬 ${w.exKo}`) : null),
          answerRow,
          poolRow);
        draw();
      }

      show();
      return () => { alive = false; timers.forEach(clearTimeout); ctx.stopSpeaking(); };
    },
  };
}
