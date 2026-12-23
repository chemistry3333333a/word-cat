// C 철자 맞추기: 뜻 + 🔊, 글자 타일을 눌러 빈칸 채우기. 다 채우면 자동 채점.
import { h, topBar, speakBtn, feedback, recorder } from './kit.js';
import { letterTiles, checkSpelling } from '../core/choices.js';

export default {
  id: 'C',
  mount(el, round, ctx, done) {
    const rec = recorder('C');
    const words = round.words;
    let idx = 0, alive = true, finished = false;
    const timers = [];
    const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));

    const bar = topBar(ctx);
    const body = h('div', { class: 'col ls-col' });
    el.append(bar.el, body);

    function next() {
      if (!alive) return;
      if (idx >= words.length) { finish(); return; }
      const w = words[idx];
      bar.setProgress(idx / words.length);
      bar.setRight(`${idx + 1}/${words.length}`);

      // 슬롯: 글자면 채울 칸, 공백·기호는 고정
      const slots = [...w.en].map(ch => {
        const isLetter = /[a-z]/i.test(ch);
        const node = h('div', { class: ch === ' ' ? 'slot space' : 'slot' }, isLetter || ch === ' ' ? '' : ch);
        if (!isLetter && ch !== ' ') node.classList.add('ls-fixed');
        return { ch, isLetter, node, tile: null };
      });
      const letterSlots = slots.filter(s => s.isLetter);
      let locked = false;

      const tiles = letterTiles(w.en, 3 + (round.extraLetters || 0), ctx.rng).map(letter => {
        const t = { letter, used: false };
        t.node = h('button', { class: 'btn tile', onclick: () => pickTile(t) }, letter);
        return t;
      });

      letterSlots.forEach(s => s.node.addEventListener('click', () => {
        if (locked || !s.tile) return;
        s.tile.used = false;
        s.tile.node.classList.remove('ls-used');
        s.tile.node.disabled = false;
        s.tile = null;
        s.node.textContent = '';
        s.node.classList.remove('ls-filled');
        ctx.sfx.play('tap');
      }));

      function pickTile(t) {
        if (locked || t.used) return;
        const slot = letterSlots.find(s => !s.tile);
        if (!slot) return;
        t.used = true;
        t.node.classList.add('ls-used');
        t.node.disabled = true;
        slot.tile = t;
        slot.node.textContent = t.letter;
        slot.node.classList.add('ls-filled');
        ctx.sfx.play('tap');
        if (letterSlots.every(s => s.tile)) check();
      }

      const slotsEl = h('div', { class: 'slots' }, slots.map(s => s.node));

      async function check() {
        locked = true;
        const built = slots.map(s => (s.isLetter ? s.tile.letter : s.ch)).join('');
        const ok = checkSpelling(built, w.en);
        rec.answer(w.key, ok);
        slotsEl.classList.add(ok ? 'ls-ok' : 'ls-bad');
        if (!ok) slotsEl.classList.add('shake');
        ctx.say(w.en);
        await feedback(ctx, ok, w.en);
        if (!alive) return;
        idx += 1;
        later(next, 50);
      }

      const resetBtn = h('button', { class: 'btn btn-small', onclick: () => {
        if (locked) return;
        letterSlots.forEach(s => { if (s.tile) s.node.click(); });
      } }, '↩️ 다시');

      body.replaceChildren(...[
        w.emoji ? h('div', { class: 'ls-emoji center' }, w.emoji) : null,
        h('div', { class: 'meaning center' }, (w.ko || []).join(', ')),
        h('div', { class: 'row ls-center-row' }, speakBtn(ctx, w.en), resetBtn),
        slotsEl,
        h('div', { class: 'tiles' }, tiles.map(t => t.node))].filter(Boolean));
    }

    function finish() {
      if (finished) return;
      finished = true;
      bar.setProgress(1);
      done(rec.result());
    }

    next();
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      ctx.stopSpeaking();
    };
  },
};
