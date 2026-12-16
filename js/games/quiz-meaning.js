// A 뜻 고르기 — 영→뜻(70%, 자동 발음) 또는 뜻→영(30%) 4지선다
import { h, topBar, speakBtn, feedback, recorder } from './kit.js';
import { makeChoices } from '../core/choices.js';

const ko0 = w => ((w.ko || [])[0] || '').trim();
const koText = w => (w.ko || []).map(s => s.trim()).filter(Boolean).slice(0, 2).join(', ');

export default {
  id: 'A',
  mount(el, round, ctx, done) {
    const rec = recorder('A');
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
      const toKo = ctx.rng() < 0.7;
      const right = toKo ? ko0(w) : w.en;
      const opts = makeChoices(w, round.pool, 4, toKo ? 'ko' : 'en', ctx.rng);
      let locked = false;

      const buttons = opts.map(text => h('button', { class: 'btn', onclick: () => pickAnswer(text) }, text));
      const prompt = toKo
        ? h('div', { class: 'qz-prompt' },
            h('div', { class: 'q-sub' }, '이 단어의 뜻은?'),
            h('div', { class: 'qz-row' }, h('div', { class: 'q-word' }, w.en), speakBtn(ctx, w.en)))
        : h('div', { class: 'qz-prompt' },
            h('div', { class: 'q-sub' }, '이 뜻의 영어 단어는?'),
            h('div', { class: 'q-word qz-ko' }, koText(w)));
      body.replaceChildren(prompt, h('div', { class: 'choices' }, buttons));
      if (toKo && ctx.hasVoice) ctx.speak(w.en);

      async function pickAnswer(text) {
        if (locked || !alive) return;
        locked = true;
        const ok = text === right;
        buttons.forEach(b => {
          if (b.textContent === right) b.classList.add('is-ok');
          else if (b.textContent === text) b.classList.add('is-bad');
        });
        rec.answer(w.key, ok);
        if (!toKo && ctx.hasVoice) ctx.speak(w.en);
        await feedback(ctx, ok, toKo ? `${w.en} = ${right}` : `${right} (${koText(w)})`);
        if (!alive) return;
        i += 1;
        show();
      }
    }

    show();
    return () => { alive = false; ctx.stopSpeaking(); };
  },
};
