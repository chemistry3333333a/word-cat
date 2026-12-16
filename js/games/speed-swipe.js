// J 스와이프 O/X: D와 같은 문제를 카드 스와이프(오른쪽=맞아요, 왼쪽=틀려요)로 판정한다.
import { topBar, recorder, timer, swipeable, flyCard, h } from './kit.js';
import { oxScorer, oxSession, koOf, comboText } from './speed-ox.js';

export default {
  id: 'J',
  mount(el, round, ctx, done) {
    const rec = recorder('J');
    const limit = round.timeLimit || 60;
    const scorer = oxScorer();
    const session = oxSession(round, ctx, rec);
    const bar = topBar(ctx, { right: `⏱ ${limit}` });
    const timeouts = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timeouts.delete(id); fn(); }, ms); timeouts.add(id); };
    let finished = false, disposed = false, busy = false, q = null, card = null, unswipe = null;

    const scoreEl = h('div', { class: 'ox-score' }, '⭐ 0점');
    const comboEl = h('div', { class: 'combo' });
    const hintEl = h('div', { class: 'ox-hint' });
    const area = h('div', { class: 'swipe-area' },
      h('div', { class: 'swipe-hint left' }, '틀려요'),
      h('div', { class: 'swipe-hint right' }, '맞아요'));
    const noBtn = h('button', { class: 'btn btn-big btn-danger', onclick: () => byButton('left') }, '👈 틀려요');
    const yesBtn = h('button', { class: 'btn btn-big btn-primary', onclick: () => byButton('right') }, '맞아요 👉');

    el.append(h('div', { class: 'game speed-swipe' },
      bar.el, scoreEl, comboEl, area, hintEl, h('div', { class: 'grid2' }, noBtn, yesBtn)));

    function show() {
      if (unswipe) { unswipe(); unswipe = null; }
      if (card) card.remove();
      q = session.next();
      card = h('div', { class: 'swipe-card' },
        h('div', { class: 'q-word' }, q.word.en),
        h('div', { class: 'ox-meaning' }, `= ${q.shownKo} ?`));
      area.append(card);
      ctx.say(q.word.en);
      busy = false;
      const c = card;
      unswipe = swipeable(c, {
        onRight: () => judge(true, c),
        onLeft: () => judge(false, c),
      });
    }

    function byButton(dir) {
      if (finished || busy || !card) return;
      busy = true;
      const c = card;
      flyCard(c, dir, () => judge(dir === 'right', c));
    }

    function judge(saidTrue, c) {
      if (finished || disposed || !q || c !== card || c.answered) return;
      c.answered = true;
      busy = true;
      const right = saidTrue === q.isTrue;
      session.record(q, right);
      const r = scorer.answer(right);
      scoreEl.textContent = `⭐ ${scorer.score}점`;
      comboEl.textContent = comboText(r.combo);
      if (right) {
        ctx.sfx.play(r.comboHit ? 'combo' : 'ok');
        if (r.comboHit) { comboEl.classList.remove('pop'); void comboEl.offsetWidth; comboEl.classList.add('pop'); }
        hintEl.textContent = '';
        show();
      } else {
        ctx.sfx.play('bad');
        ctx.sfx.vibrate(60);
        hintEl.textContent = `아쉬워! ${q.word.en} = ${koOf(q.word)}`;
        later(() => { if (!finished) show(); }, 300);
      }
    }

    const t = timer(limit, left => {
      bar.setRight(`⏱ ${left}`);
      bar.setProgress((limit - left) / limit);
    }, () => {
      finished = true;
      if (unswipe) { unswipe(); unswipe = null; }
      hintEl.textContent = `시간 끝! ⭐ ${scorer.score}점`;
      ctx.sfx.play('win');
      later(() => { if (!disposed) done(rec.result({ score: scorer.score })); }, 800);
    });

    show();

    return () => {
      disposed = true;
      t.stop();
      if (unswipe) unswipe();
      timeouts.forEach(clearTimeout);
      timeouts.clear();
    };
  },
};
