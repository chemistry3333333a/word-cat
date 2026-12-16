// N 바구니 분류 — 단어 카드를 품사 바구니로 끌어서 넣기(바구니 탭도 가능)
import { h, topBar, speakBtn, feedback, recorder } from './kit.js';

export const POS = {
  noun: { name: '명사', emoji: '🏷️' },
  verb: { name: '동사', emoji: '🏃' },
  adj: { name: '형용사', emoji: '🎨' },
  adv: { name: '부사', emoji: '⚡' },
};
const ORDER = ['noun', 'verb', 'adj', 'adv'];

// 이번 판에 나온 품사 바구니(고정 순서). 최소 2개 — 하나뿐이면 다른 품사 하나를 더한다.
export function basketsFor(words) {
  const present = new Set(words.map(w => w.pos).filter(p => POS[p]));
  const out = ORDER.filter(p => present.has(p));
  if (out.length < 2) {
    for (const p of ORDER) {
      if (out.length >= 2) break;
      if (!out.includes(p)) out.push(p);
    }
    out.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  }
  return out;
}

const koText = w => (w.ko || []).map(s => s.trim()).filter(Boolean).slice(0, 2).join(', ');

export default {
  id: 'N',
  mount(el, round, ctx, done) {
    const rec = recorder('N');
    const words = round.words.filter(w => POS[w.pos]);
    const n = words.length;
    let i = 0, alive = true, locked = false, detachDrag = () => {};
    const bar = topBar(ctx, { right: `1/${n}` });
    const stage = h('div', { class: 'qz-sort-stage' });
    const keys = basketsFor(words);
    const baskets = keys.map(p => h('button', { class: 'qz-basket', 'data-pos': p, onclick: () => answer(p) },
      h('span', { class: 'e' }, POS[p].emoji), h('span', {}, POS[p].name)));
    el.append(bar.el,
      h('div', { class: 'q-sub' }, '어느 바구니에 넣을까? (끌어서 넣거나 바구니를 눌러)'),
      stage,
      h('div', { class: `qz-baskets n${keys.length}` }, baskets));

    let card = null;

    function show() {
      if (!alive) return;
      detachDrag();
      if (i >= n) { bar.setProgress(1); done(rec.result()); return; }
      bar.setProgress(i / n);
      bar.setRight(`${i + 1}/${n}`);
      baskets.forEach(b => b.classList.remove('is-ok', 'is-bad', 'hover'));
      const w = words[i];
      card = h('div', { class: 'qz-sort-card pop' },
        h('div', { class: 'qz-row' }, h('div', { class: 'q-word' }, w.en), speakBtn(ctx, w.en)),
        h('div', { class: 'q-sub' }, koText(w)));
      stage.replaceChildren(card);
      ctx.say(w.en);
      locked = false;
      detachDrag = dragify(card);
    }

    function basketAt(x, y) {
      return baskets.find(b => {
        const r = b.getBoundingClientRect();
        return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      }) || null;
    }

    function dragify(c) {
      let sx = 0, sy = 0, active = false, over = null;
      const down = e => {
        if (locked || e.target.closest('.speak-btn')) return;
        active = true; sx = e.clientX; sy = e.clientY;
        c.classList.add('dragging');
        c.setPointerCapture?.(e.pointerId);
      };
      const move = e => {
        if (!active) return;
        c.style.transform = `translate(${e.clientX - sx}px, ${e.clientY - sy}px) scale(.9)`;
        const b = basketAt(e.clientX, e.clientY);
        if (b !== over) { over?.classList.remove('hover'); over = b; over?.classList.add('hover'); }
      };
      const up = e => {
        if (!active) return;
        active = false;
        c.classList.remove('dragging');
        over?.classList.remove('hover');
        const b = basketAt(e.clientX, e.clientY);
        over = null;
        if (b) answer(b.dataset.pos);
        else c.style.transform = '';
      };
      const cancel = () => { active = false; c.classList.remove('dragging'); over?.classList.remove('hover'); over = null; c.style.transform = ''; };
      c.addEventListener('pointerdown', down);
      c.addEventListener('pointermove', move);
      c.addEventListener('pointerup', up);
      c.addEventListener('pointercancel', cancel);
      return () => {
        c.removeEventListener('pointerdown', down);
        c.removeEventListener('pointermove', move);
        c.removeEventListener('pointerup', up);
        c.removeEventListener('pointercancel', cancel);
      };
    }

    async function answer(pos) {
      if (locked || !alive || i >= n) return;
      locked = true;
      const w = words[i];
      const ok = pos === w.pos;
      baskets.forEach(b => {
        if (b.dataset.pos === w.pos) b.classList.add('is-ok');
        else if (b.dataset.pos === pos) b.classList.add('is-bad');
      });
      if (card) {
        card.classList.add(ok ? 'in' : 'out');
        if (!ok) card.style.transform = '';
      }
      rec.answer(w.key, ok);
      await feedback(ctx, ok, `${w.en} → ${POS[w.pos].emoji} ${POS[w.pos].name}`);
      if (!alive) return;
      i += 1;
      show();
    }

    show();
    return () => { alive = false; detachDrag(); ctx.stopSpeaking(); };
  },
};
