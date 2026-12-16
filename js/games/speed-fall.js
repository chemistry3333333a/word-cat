// G 떨어지는 단어: 위에서 떨어지는 뜻 블록이 바닥에 닿기 전에 맞는 영어 버튼을 누른다. 하트 3개.
import { topBar, recorder, h } from './kit.js';
import { makeChoices } from '../core/choices.js';

const MAX_BLOCKS = 20;
const HEARTS = 3;
const START_SECONDS = 6; // 처음 속도: 놀이 영역을 6초에 지나감
const SPEEDUP = 1.08;    // 정답마다 8% 빨라짐

const koOf = w => (w.ko?.[0] || '').trim();

export default {
  id: 'G',
  mount(el, round, ctx, done) {
    const rec = recorder('G');
    const words = round.words;
    const timeouts = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timeouts.delete(id); fn(); }, ms); timeouts.add(id); };
    const judged = new Set();
    let hearts = HEARTS, score = 0, combo = 0, blocks = 0, mult = 1;
    let state = 'idle', y = 0, last = null, raf = 0, word = null, disposed = false, buttons = [];

    const heartText = () => '❤️'.repeat(hearts) + '🤍'.repeat(HEARTS - hearts);
    const bar = topBar(ctx, { right: heartText() });
    const scoreEl = h('div', { class: 'ox-score' }, '⭐ 0점');
    const comboEl = h('div', { class: 'combo' });
    const block = h('div', { class: 'fall-block' });
    const area = h('div', { class: 'fall-area' }, block);
    const choicesEl = h('div', { class: 'grid2 fall-choices' });

    el.append(h('div', { class: 'game speed-fall' },
      bar.el, h('div', { class: 'row fall-info' }, scoreEl, comboEl), area, choicesEl));

    const areaH = () => area.clientHeight || 360;
    const limitY = () => Math.max(40, areaH() - (block.offsetHeight || 48));
    const place = () => { block.style.transform = `translate(-50%, ${y}px)`; };

    const record = (key, ok) => {
      if (judged.has(key)) return;
      judged.add(key);
      rec.answer(key, ok);
    };

    function spawn() {
      if (disposed) return;
      if (hearts <= 0 || blocks >= MAX_BLOCKS || !words.length) return finish();
      word = words[blocks % words.length];
      blocks += 1;
      bar.setProgress((blocks - 1) / MAX_BLOCKS);
      y = 0;
      last = null;
      block.textContent = koOf(word);
      block.className = 'fall-block';
      place();
      buttons = makeChoices(word, round.pool, 4, 'en', ctx.rng).map(en => {
        const b = h('button', { class: 'btn' }, en);
        b.addEventListener('click', () => tap(en, b));
        return b;
      });
      choicesEl.replaceChildren(...buttons);
      state = 'fall';
    }

    function loop(t) {
      raf = requestAnimationFrame(loop);
      if (state !== 'fall') { last = null; return; }
      if (last === null) { last = t; return; }
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      y += (areaH() / START_SECONDS) * mult * dt;
      const lim = limitY();
      if (y >= lim) { y = lim; place(); miss(null); return; }
      place();
    }

    function tap(en, b) {
      if (state !== 'fall') return;
      if (en === word.en) {
        state = 'hit';
        combo += 1;
        score += 10 + (combo - 1);
        mult *= SPEEDUP;
        record(word.key, true);
        ctx.say(word.en);
        ctx.sfx.play(combo > 0 && combo % 5 === 0 ? 'combo' : 'ok');
        b.classList.add('is-ok');
        block.classList.add('hit');
        scoreEl.textContent = `⭐ ${score}점`;
        comboEl.textContent = combo >= 2 ? `🔥 ${combo}콤보!` : '';
        later(spawn, 250);
      } else {
        miss(b);
      }
    }

    function miss(b) {
      state = 'reveal';
      combo = 0;
      comboEl.textContent = '';
      hearts -= 1;
      bar.setRight(heartText());
      record(word.key, false);
      ctx.sfx.play('bad');
      ctx.sfx.vibrate(80);
      if (b) b.classList.add('is-bad');
      for (const x of buttons) if (x.textContent === word.en) x.classList.add('is-ok');
      block.classList.add('miss');
      block.textContent = `${koOf(word)} = ${word.en}`;
      ctx.say(word.en);
      later(spawn, 1100);
    }

    function finish() {
      state = 'over';
      cancelAnimationFrame(raf);
      bar.setProgress(1);
      block.className = 'fall-block over';
      block.textContent = hearts > 0 ? `끝! ⭐ ${score}점 🎉` : `하트가 다 떨어졌어! ⭐ ${score}점`;
      y = Math.max(0, areaH() / 2 - 30);
      place();
      choicesEl.replaceChildren();
      ctx.sfx.play(hearts > 0 ? 'win' : 'bad');
      later(() => { if (!disposed) done(rec.result({ score })); }, 900);
    }

    raf = requestAnimationFrame(loop);
    spawn();

    return () => {
      disposed = true;
      state = 'over';
      cancelAnimationFrame(raf);
      timeouts.forEach(clearTimeout);
      timeouts.clear();
    };
  },
};
