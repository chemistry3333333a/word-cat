// K 스와이프 자가 점검: 오른쪽 = 외웠어, 왼쪽 = 헷갈려, 위 = ⭐ 즐겨찾기(그다음 다시 판정)
import { h, topBar, speakBtn, recorder, swipeable, flyCard } from './kit.js';

export default {
  id: 'K',
  mount(el, round, ctx, done) {
    const rec = recorder('K');
    const words = round.words;
    let idx = 0, alive = true, busy = false, unswipe = null, card = null, finished = false;
    const favDone = new Set();
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));

    const bar = topBar(ctx);
    const area = h('div', { class: 'swipe-area' },
      h('div', { class: 'swipe-hint left' }, '← 헷갈려'),
      h('div', { class: 'swipe-hint right' }, '외웠어 →'));
    const upHint = h('div', { class: 'q-sub' }, '⬆️ 위로 밀면 ⭐ 즐겨찾기');
    const btnLeft = h('button', { class: 'btn btn-danger grow', onclick: () => byButton('left') }, '← 헷갈려');
    const btnFav = h('button', { class: 'btn btn-gold', 'aria-label': '즐겨찾기', onclick: () => byButton('up') }, '⭐');
    const btnRight = h('button', { class: 'btn btn-primary grow', onclick: () => byButton('right') }, '외웠어 →');
    el.append(bar.el, area, upHint, h('div', { class: 'row' }, btnLeft, btnFav, btnRight));

    function setButtons(on) { btnLeft.disabled = btnFav.disabled = btnRight.disabled = !on; }

    function updateBar() {
      bar.setProgress(idx / words.length);
      bar.setRight(`${Math.min(idx + 1, words.length)}/${words.length}`);
    }

    function removeCard() {
      if (unswipe) { unswipe(); unswipe = null; }
      if (card) { card.remove(); card = null; }
    }

    function show() {
      if (!alive) return;
      removeCard();
      area.querySelector('.ls-reveal')?.remove();
      if (idx >= words.length) { finish(); return; }
      const w = words[idx];
      busy = false;
      setButtons(true);
      btnFav.disabled = favDone.has(w.key);
      card = h('div', { class: 'swipe-card' },
        w.emoji ? h('div', { class: 'ls-emoji' }, w.emoji) : null,
        h('div', { class: 'q-word' }, w.en),
        speakBtn(ctx, w.en),
        favDone.has(w.key) ? h('div', { class: 'q-sub' }, '⭐ 즐겨찾기에 넣었어! 이제 판정해 줘') : null);
      area.append(card);
      unswipe = swipeable(card, {
        onLeft: () => handle('left'),
        onRight: () => handle('right'),
        onUp: favDone.has(w.key) ? undefined : () => handle('up'),
      });
      updateBar();
      if (ctx.hasVoice) later(() => ctx.speak(w.en), 200);
    }

    function byButton(dir) {
      if (busy || !card) return;
      if (dir === 'up' && favDone.has(words[idx].key)) return;
      busy = true;
      setButtons(false);
      flyCard(card, dir, () => alive && handle(dir, true));
    }

    function handle(dir, fromButton = false) {
      if (!alive) return;
      if (busy && !fromButton) return;
      busy = true;
      setButtons(false);
      const w = words[idx];
      if (dir === 'up') {
        if (!favDone.has(w.key)) { rec.mark(w.key, 'fav'); favDone.add(w.key); }
        ctx.sfx.play('tap');
        show(); // 같은 카드가 다시 나와 판정
        return;
      }
      if (dir === 'right') {
        rec.mark(w.key, 'known');
        ctx.sfx.play('ok');
      } else {
        rec.mark(w.key, 'confused');
        rec.answer(w.key, true);
        ctx.sfx.play('tap');
      }
      removeCard();
      // 뜻을 잠깐 보여 주기
      area.append(h('div', { class: `ls-reveal ${dir === 'right' ? 'ok' : 'bad'}` },
        h('div', { class: 'q-word ls-small-word' }, w.en),
        h('div', { class: 'meaning' }, (w.ko || []).join(', ')),
        h('div', { class: 'q-sub' }, dir === 'right' ? '외웠어! 😎' : '다시 보자! 💪')));
      idx += 1;
      bar.setProgress(idx / words.length);
      later(show, 650);
    }

    function finish() {
      if (finished) return;
      finished = true;
      done(rec.result());
    }

    show();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      if (unswipe) unswipe();
      ctx.stopSpeaking();
    };
  },
};
