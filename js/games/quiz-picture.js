// L 그림 보고 맞히기 — 큰 이모지 + 영어 보기 4개
import { h, topBar, feedback, recorder } from './kit.js';
import { makeChoices, otherPictures } from '../core/choices.js';

const koText = w => (w.ko || []).map(s => s.trim()).filter(Boolean).slice(0, 2).join(', ');

export default {
  id: 'L',
  mount(el, round, ctx, done) {
    const rec = recorder('L');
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
      const opts = makeChoices(w, otherPictures(w, round.pool), 4 + (round.extraChoices || 0), 'en', ctx.rng);
      let locked = false;
      const pic = w.emoji ? h('div', { class: 'big-emoji qz-pic' }, w.emoji) : h('div', { class: 'q-word qz-ko' }, koText(w));
      const buttons = opts.map(text => h('button', { class: 'btn', onclick: () => pickAnswer(text) }, text));
      body.replaceChildren(
        h('div', { class: 'q-sub' }, '이 그림에 맞는 단어는?'),
        pic,
        h('div', { class: 'choices' }, buttons));

      async function pickAnswer(text) {
        if (locked || !alive) return;
        locked = true;
        const ok = text === w.en;
        buttons.forEach(b => {
          if (b.textContent === w.en) b.classList.add('is-ok');
          else if (b.textContent === text) b.classList.add('is-bad');
        });
        rec.answer(w.key, ok);
        ctx.say(w.en);
        pic.append(h('div', { class: 'qz-pic-label' }, `${w.en} · ${koText(w)}`));
        await feedback(ctx, ok, `${w.en} (${koText(w)})`);
        if (!alive) return;
        i += 1;
        show();
      }
    }

    show();
    return () => { alive = false; ctx.stopSpeaking(); };
  },
};
