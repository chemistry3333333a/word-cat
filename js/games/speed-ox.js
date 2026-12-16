// D 60초 O/X: 영어 + "= 뜻 ?"이 맞는지 O/X로 빠르게 판정한다. 점수 = 정답 수 + 콤보 보너스.
import { topBar, recorder, timer, h } from './kit.js';
import { oxQuestions } from '../core/choices.js';

// 순수 점수 계산기(D·J 공용). 정답 +1, 콤보 5 이상이면 답마다 +1 보너스, 5콤보마다 comboHit.
export function oxScorer() {
  let combo = 0, score = 0, correct = 0;
  return {
    answer(right) {
      if (!right) { combo = 0; return { combo, comboHit: false, gained: 0 }; }
      correct += 1;
      combo += 1;
      const gained = 1 + (combo >= 5 ? 1 : 0);
      score += gained;
      return { combo, comboHit: combo % 5 === 0, gained };
    },
    get score() { return score; },
    get combo() { return combo; },
    get correct() { return correct; },
  };
}

// 문제 공급기: 다 쓰면 새로 만든다. 단어별 첫 판정만 기록한다.
export function oxSession(round, ctx, rec) {
  let qs = oxQuestions(round.words, round.pool, 200, ctx.rng), i = 0;
  const judged = new Set();
  return {
    next() {
      if (i >= qs.length) { qs = oxQuestions(round.words, round.pool, 200, ctx.rng); i = 0; }
      return qs[i++];
    },
    record(q, userWasRight) {
      if (judged.has(q.word.key)) return;
      judged.add(q.word.key);
      rec.answer(q.word.key, userWasRight);
    },
  };
}

export const koOf = w => (w.ko?.[0] || '').trim();

export function comboText(combo) {
  return combo >= 2 ? `🔥 ${combo}콤보!` : '';
}

export default {
  id: 'D',
  mount(el, round, ctx, done) {
    const rec = recorder('D');
    const limit = round.timeLimit || 60;
    const scorer = oxScorer();
    const session = oxSession(round, ctx, rec);
    const bar = topBar(ctx, { right: `⏱ ${limit}` });
    const timeouts = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timeouts.delete(id); fn(); }, ms); timeouts.add(id); };
    let finished = false, disposed = false, busy = false, q = null;

    const scoreEl = h('div', { class: 'ox-score' }, '⭐ 0점');
    const comboEl = h('div', { class: 'combo' });
    const wordEl = h('div', { class: 'q-word' });
    const meanEl = h('div', { class: 'ox-meaning' });
    const card = h('div', { class: 'ox-card' }, wordEl, meanEl);
    const hintEl = h('div', { class: 'ox-hint' });
    const oBtn = h('button', { class: 'btn btn-big ox-btn ox-o', onclick: () => answer(true) }, '⭕', h('small', {}, '맞아'));
    const xBtn = h('button', { class: 'btn btn-big ox-btn ox-x', onclick: () => answer(false) }, '❌', h('small', {}, '아니야'));

    el.append(h('div', { class: 'game speed-ox' },
      bar.el, scoreEl, comboEl, card, hintEl, h('div', { class: 'ox-row' }, oBtn, xBtn)));

    function show() {
      q = session.next();
      wordEl.textContent = q.word.en;
      ctx.say(q.word.en);
      meanEl.textContent = `= ${q.shownKo} ?`;
      card.classList.remove('is-ok', 'is-bad');
    }

    function answer(saidTrue) {
      if (finished || busy || !q) return;
      const right = saidTrue === q.isTrue;
      session.record(q, right);
      const r = scorer.answer(right);
      scoreEl.textContent = `⭐ ${scorer.score}점`;
      comboEl.textContent = comboText(r.combo);
      if (right) {
        ctx.sfx.play(r.comboHit ? 'combo' : 'ok');
        if (r.comboHit) { comboEl.classList.remove('pop'); void comboEl.offsetWidth; comboEl.classList.add('pop'); }
        hintEl.textContent = '';
      } else {
        ctx.sfx.play('bad');
        ctx.sfx.vibrate(60);
        hintEl.textContent = `아쉬워! ${q.word.en} = ${koOf(q.word)}`;
      }
      card.classList.add(right ? 'is-ok' : 'is-bad');
      busy = true;
      later(() => { busy = false; if (!finished) show(); }, right ? 180 : 450);
    }

    const t = timer(limit, left => {
      bar.setRight(`⏱ ${left}`);
      bar.setProgress((limit - left) / limit);
    }, () => {
      finished = true;
      hintEl.textContent = `시간 끝! ⭐ ${scorer.score}점`;
      ctx.sfx.play('win');
      later(() => { if (!disposed) done(rec.result({ score: scorer.score })); }, 800);
    });

    show();

    return () => {
      disposed = true;
      t.stop();
      timeouts.forEach(clearTimeout);
      timeouts.clear();
    };
  },
};
