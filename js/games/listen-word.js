// P 들린 단어 고르기 — 문장을 듣고, 그 안에서 들린 단어를 4개 중에 고르기
// 보기 중 나머지 3개는 문장에 나오지 않는 단어. 👀 빈칸 문장 보기는 힌트로 기록.
import { h, topBar, feedback, recorder, highlightWord, listenControls } from './kit.js';
import { heardChoices, blankSentence } from '../core/choices.js';

const koText = w => (w.ko || []).map(s => s.trim()).filter(Boolean).slice(0, 2).join(', ');

export default {
  id: 'P',
  mount(el, round, ctx, done) {
    const rec = recorder('P');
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
      const opts = heardChoices(w, round.pool, 4, ctx.rng);
      const ctl = listenControls(ctx, w.ex);
      let locked = false, peeked = false;

      const text = h('div', { class: 'ls-text hidden' }, '👀 빈칸 문장을 보면 힌트로 기록돼');
      const peekBtn = h('button', {
        class: 'btn btn-small', onclick: () => {
          if (locked || peeked) return;
          peeked = true;
          const b = blankSentence(w.ex, w.en);
          text.replaceChildren(b.before, h('span', { class: 'qz-blank' }, ' ? '), b.after);
          text.classList.remove('hidden');
          peekBtn.disabled = true;
        },
      }, '👀 빈칸 보기');
      const prompt = h('div', { class: 'qz-prompt ls-prompt' },
        h('div', { class: 'q-sub' }, '문장에서 들린 단어는 뭘까?'),
        ctl.big,
        h('div', { class: 'row ls-tools' }, ctl.slow, peekBtn),
        text);
      const buttons = opts.map(t => h('button', { class: 'btn', onclick: () => pick(t) }, t));
      body.replaceChildren(prompt, h('div', { class: 'choices' }, buttons));
      later(() => ctl.play(0.9), 250);

      async function pick(t) {
        if (locked || !alive) return;
        locked = true;
        const ok = t === w.en;
        buttons.forEach(b => {
          if (b.textContent === w.en) b.classList.add('is-ok');
          else if (b.textContent === t) b.classList.add('is-bad');
        });
        rec.answer(w.key, ok, peeked && ok ? { hint: true } : {});
        text.replaceChildren(...highlightWord(w.ex, w.en), h('div', { class: 'ls-word' }, w.exKo), h('div', { class: 'ls-word' }, `${w.en} = ${koText(w)}`));
        text.classList.remove('hidden');
        peekBtn.disabled = true;
        ctx.say(w.en);
        await feedback(ctx, ok, `${w.en} (${koText(w)})`, { ms: ok ? 1500 : 2200 });
        if (!alive) return;
        i += 1;
        show();
      }
    }

    show();
    return () => { alive = false; timers.forEach(clearTimeout); ctx.stopSpeaking(); };
  },
};
