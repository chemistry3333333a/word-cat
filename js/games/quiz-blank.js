// H 문장 빈칸 — 예문 속 빈칸에 맞는 영어 단어 고르기(보기 3개)
import { h, topBar, speakBtn, feedback, recorder } from './kit.js';
import { makeChoices, blankSentence } from '../core/choices.js';

const koText = w => (w.ko || []).map(s => s.trim()).filter(Boolean).slice(0, 2).join(', ');

export default {
  id: 'H',
  mount(el, round, ctx, done) {
    const rec = recorder('H');
    const words = round.words;
    const n = words.length;
    let i = 0, alive = true;
    const bar = topBar(ctx, { right: `1/${n}` });
    const body = h('div', { class: 'qz-body' });
    el.append(bar.el, body);

    function show() {
      if (!alive) return;
      if (i >= n) { bar.setProgress(1); done(rec.result()); return; }
      bar.setProgress(i / n);
      bar.setRight(`${i + 1}/${n}`);
      const w = words[i];
      const parts = blankSentence(w.ex, w.en);
      const opts = makeChoices(w, round.pool, 3 + (round.extraChoices || 0), 'en', ctx.rng);
      let locked = false;

      const blank = h('span', { class: 'qz-blank' }, '____');
      const sentence = parts
        ? h('div', { class: 'qz-sentence' }, parts.before, blank, parts.after)
        : h('div', { class: 'qz-sentence' }, blank, h('small', { class: 'muted' }, ` (뜻: ${koText(w)})`));
      const buttons = opts.map(text => h('button', { class: 'btn', onclick: () => pickAnswer(text) }, text));
      body.replaceChildren(...[
        h('div', { class: 'q-sub' }, '빈칸에 들어갈 단어는?'),
        sentence,
        parts && w.exKo ? h('div', { class: 'qz-exko' }, w.exKo) : null,
        h('div', { class: 'choices' }, buttons)].filter(Boolean));

      async function pickAnswer(text) {
        if (locked || !alive) return;
        locked = true;
        const ok = text === w.en;
        buttons.forEach(b => {
          if (b.textContent === w.en) b.classList.add('is-ok');
          else if (b.textContent === text) b.classList.add('is-bad');
        });
        blank.textContent = w.en;
        blank.classList.add(ok ? 'ok' : 'bad');
        rec.answer(w.key, ok);
        if (!ok) ctx.say(w.en);
        if (ok && ctx.hasVoice) {
          ctx.say(parts ? w.ex : w.en);
          const sb = speakBtn(ctx, parts ? w.ex : w.en);
          if (sb) sentence.append(' ', sb);
        }
        await feedback(ctx, ok, `${w.en} (${koText(w)})`, { ms: 1400, wait: true });
        if (!alive) return;
        i += 1;
        show();
      }
    }

    show();
    return () => { alive = false; ctx.stopSpeaking(); };
  },
};
