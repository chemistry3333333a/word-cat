// E 암기 카드: 앞면 영어+🔊 → 탭해서 뒤집기 → 뜻·예문. 몰라요는 뒤로, 모두 알아요면 끝.
import { h, topBar, speakBtn, recorder } from './kit.js';

export default {
  id: 'E',
  mount(el, round, ctx, done) {
    const rec = recorder('E');
    const words = round.words;
    const queue = [...words];
    const knownKeys = new Set();
    let alive = true, flipped = false, busy = false, current = null;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));

    const bar = topBar(ctx);
    const cardHolder = h('div', { class: 'ls-card-holder' });
    const btnNo = h('button', { class: 'btn btn-danger btn-big grow', disabled: true, onclick: () => judge(false) }, '😵 몰라요');
    const btnYes = h('button', { class: 'btn btn-primary btn-big grow', disabled: true, onclick: () => judge(true) }, '😎 알아요');
    const hint = h('div', { class: 'q-sub' }, '카드를 눌러서 뒤집어 봐!');
    el.append(bar.el, cardHolder, hint, h('div', { class: 'row' }, btnNo, btnYes));

    function updateBar() {
      bar.setProgress(knownKeys.size / words.length);
      bar.setRight(`${knownKeys.size}/${words.length}`);
    }

    function show() {
      if (!alive) return;
      if (!queue.length) { finish(); return; }
      current = queue[0];
      flipped = false;
      busy = false;
      btnNo.disabled = btnYes.disabled = true;
      hint.textContent = '카드를 눌러서 뒤집어 봐!';
      const w = current;
      const flip = h('div', { class: 'flip' },
        h('div', { class: 'flip-inner' },
          h('div', { class: 'flip-face front' },
            w.emoji ? h('div', { class: 'ls-emoji' }, w.emoji) : null,
            h('div', { class: 'q-word' }, w.en),
            speakBtn(ctx, w.en),
            h('div', { class: 'q-sub' }, '👆 눌러서 뜻 보기')),
          h('div', { class: 'flip-face back' },
            h('div', { class: 'q-word ls-small-word' }, w.en),
            h('div', { class: 'meaning' }, (w.ko || []).join(', ')),
            w.ex ? h('div', { class: 'example' }, w.ex) : null,
            w.exKo ? h('div', { class: 'example-ko' }, w.exKo) : null,
            speakBtn(ctx, w.ex || w.en))));
      flip.addEventListener('click', () => {
        if (busy) return;
        flipped = !flipped;
        flip.classList.toggle('flipped', flipped);
        ctx.sfx.play('tap');
        if (flipped) {
          btnNo.disabled = btnYes.disabled = false;
          hint.textContent = '알고 있었어?';
        }
      });
      cardHolder.replaceChildren(flip);
      updateBar();
      if (ctx.hasVoice) later(() => ctx.speak(w.en), 250);
    }

    function judge(known) {
      if (!flipped || busy || !current) return;
      busy = true;
      btnNo.disabled = btnYes.disabled = true;
      const w = queue.shift();
      if (known) {
        rec.answer(w.key, true);
        knownKeys.add(w.key);
        ctx.sfx.play('ok');
      } else {
        rec.mark(w.key, 'confused');
        queue.push(w);
        ctx.sfx.play('tap');
      }
      updateBar();
      const card = cardHolder.firstChild;
      if (card) card.classList.add(known ? 'ls-out-right' : 'ls-out-left');
      later(show, 220);
    }

    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      done(rec.result());
    }

    show();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      ctx.stopSpeaking();
    };
  },
};
