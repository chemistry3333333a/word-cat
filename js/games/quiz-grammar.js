// 문법 퀴즈 공통(조동사 X, 의문사 QW, 전치사 QP) — 빈칸에 알맞은 말 고르기, 또는 문장 속 그 말의 뜻 고르기. 문제는 core/grammar.js가 만든다
import { h, topBar, speakBtn, feedback, recorder, learnCard } from './kit.js';

export const makeGrammarQuiz = id => ({
  id,
  mount(el, round, ctx, done) {
    const rec = recorder(id);
    const qs = round.words;
    const n = qs.length;
    let i = 0, alive = true;
    const bar = topBar(ctx, { right: `1/${n}` });
    const body = h('div', { class: 'qz-body' });
    el.append(bar.el, body);

    function show() {
      if (!alive) return;
      if (i >= n) { bar.setProgress(1); done(rec.result()); return; }
      bar.setProgress(i / n);
      bar.setRight(`${i + 1}/${n}`);
      const q = qs[i];
      // 처음 보는 뜻이면 배우기 카드부터(한 번만)
      if (q.intro && !q.learned) { q.learned = true; learnCard(body, ctx, q).then(show); return; }
      const fill = q.type === 'fill';
      const blank = h('span', { class: fill ? 'qz-blank' : 'qz-blank ok' }, fill ? '____' : q.word);
      const prompt = fill
        ? h('div', { class: 'qz-prompt' },
            h('div', { class: 'q-sub' }, '빈칸에 알맞은 말은?'),
            h('div', { class: 'qz-sentence' }, q.before, blank, q.after),
            h('div', { class: 'qz-exko' }, q.exKo))
        : h('div', { class: 'qz-prompt' },
            h('div', { class: 'q-sub' }, `여기서 ‘${q.word}’는 무슨 뜻일까?`),
            h('div', { class: 'qz-row' }, h('div', { class: 'qz-sentence' }, q.before, blank, q.after), speakBtn(ctx, q.ex)));
      let locked = false;
      const buttons = q.options.map(text => h('button', { class: 'btn', onclick: () => pick(text) }, text));
      body.replaceChildren(prompt, h('div', { class: 'choices' }, buttons));
      if (!fill) ctx.say(q.ex);

      async function pick(text) {
        if (locked || !alive) return;
        locked = true;
        const ok = text === q.right;
        buttons.forEach(b => {
          if (b.textContent === q.right) b.classList.add('is-ok');
          else if (b.textContent === text) b.classList.add('is-bad');
        });
        if (fill) { blank.textContent = q.right; blank.classList.add(ok ? 'ok' : 'bad'); }
        rec.answer(q.key, ok);
        ctx.say(q.ex);
        // 틀렸을 때는 문장 뜻까지 보여 준다
        const note = fill ? `${q.right} = ${q.meaning}` : `${q.ex} → ${q.exKo}`;
        await feedback(ctx, ok, note, { ms: ok ? 1400 : 4500 });
        if (!alive) return;
        i += 1;
        show();
      }
    }

    show();
    return () => { alive = false; ctx.stopSpeaking(); };
  },
});
