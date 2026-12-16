// B 짝맞추기: 영어 6개 + 뜻 6개를 섞은 12칸에서 짝을 찾는다. 기록(초)이 점수(낮을수록 좋음).
import { topBar, recorder, h } from './kit.js';
import { shuffle } from '../core/choices.js';

const koOf = w => (w.ko?.[0] || '').trim();

export default {
  id: 'B',
  mount(el, round, ctx, done) {
    const rec = recorder('B');
    const words = round.words.slice(0, 6);
    const total = words.length;
    const start = Date.now();
    const bar = topBar(ctx, { right: '⏱ 0초' });
    const timeouts = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timeouts.delete(id); fn(); }, ms); timeouts.add(id); };
    let disposed = false, finished = false, matched = 0, first = null;
    const mistaken = new Set();
    const elapsed = () => Math.max(1, Math.round((Date.now() - start) / 1000));

    const tick = setInterval(() => bar.setRight(`⏱ ${elapsed()}초`), 1000);

    const tiles = shuffle([
      ...words.map(w => ({ side: 'en', word: w, text: w.en })),
      ...words.map(w => ({ side: 'ko', word: w, text: koOf(w) })),
    ], ctx.rng).map(t => {
      t.el = h('button', { class: `btn match-tile ${t.side}`, onclick: () => tap(t) }, t.text);
      return t;
    });

    const status = h('div', { class: 'q-sub' }, `짝 0/${total}`);
    el.append(h('div', { class: 'game speed-match' },
      bar.el,
      h('div', { class: 'q-sub' }, '영어와 뜻을 짝지어 봐!'),
      h('div', { class: 'match-grid' }, tiles.map(t => t.el)),
      status));

    function tap(t) {
      if (finished || t.done) return;
      ctx.sfx.play('tap');
      if (t.side === 'en') ctx.say(t.word.en);
      if (!first) { first = t; t.el.classList.add('is-picked'); return; }
      if (first === t) { t.el.classList.remove('is-picked'); first = null; return; }
      if (first.side === t.side) { // 같은 쪽을 또 누르면 선택만 바꾼다
        first.el.classList.remove('is-picked');
        first = t; t.el.classList.add('is-picked');
        return;
      }
      const a = first, b = t;
      first = null;
      a.el.classList.remove('is-picked');
      const en = a.side === 'en' ? a : b, ko = a.side === 'en' ? b : a;
      if (koOf(en.word) === ko.text) {
        en.done = ko.done = true;
        for (const x of [en, ko]) { x.el.classList.add('is-ok', 'pop'); x.el.disabled = true; }
        later(() => { en.el.classList.add('gone'); ko.el.classList.add('gone'); }, 300);
        ctx.sfx.play('ok');
        ctx.say(en.word.en);
        if (!mistaken.has(en.word.key)) rec.answer(en.word.key, true);
        matched += 1;
        bar.setProgress(matched / total);
        status.textContent = `짝 ${matched}/${total}`;
        if (matched >= total) finish();
      } else {
        ctx.sfx.play('bad');
        ctx.sfx.vibrate(60);
        if (!mistaken.has(en.word.key)) { mistaken.add(en.word.key); rec.answer(en.word.key, false); }
        for (const x of [a, b]) {
          x.el.classList.remove('shake');
          void x.el.offsetWidth;
          x.el.classList.add('shake', 'is-bad');
        }
        later(() => { for (const x of [a, b]) if (!x.done) x.el.classList.remove('shake', 'is-bad'); }, 350);
      }
    }

    function finish() {
      finished = true;
      clearInterval(tick);
      const secs = elapsed();
      bar.setRight(`⏱ ${secs}초`);
      status.textContent = `다 찾았어! ${secs}초 🎉`;
      ctx.sfx.play('win');
      later(() => { if (!disposed) done(rec.result({ score: secs })); }, 700);
    }

    return () => {
      disposed = true;
      clearInterval(tick);
      timeouts.forEach(clearTimeout);
      timeouts.clear();
    };
  },
};
