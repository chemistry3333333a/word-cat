// M 단어 찾기: 6×6 격자에서 손가락으로 가로/세로 줄을 그어 단어 찾기. 90초.
import { h, topBar, feedback, recorder, timer } from './kit.js';
import { wordSearch } from '../core/choices.js';

// 시작 칸 → 현재 칸을 가로/세로 직선으로 맞춘 칸 목록(더 많이 움직인 축 기준)
export function lineCells([r0, c0], [r1, c1]) {
  const dr = r1 - r0, dc = c1 - c0;
  const out = [];
  if (Math.abs(dc) >= Math.abs(dr)) {
    const step = Math.sign(dc) || 1;
    for (let c = c0; c !== c1 + step; c += step) out.push([r0, c]);
  } else {
    const step = Math.sign(dr);
    for (let r = r0; r !== r1 + step; r += step) out.push([r, c0]);
  }
  return out;
}

// 선택한 칸이 놓인 단어와 같은지(정방향/역방향 모두)
export function matchesPlaced(sel, cells) {
  if (sel.length !== cells.length) return false;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  return sel.every((p, i) => same(p, cells[i])) || sel.every((p, i) => same(p, cells[cells.length - 1 - i]));
}

const SIZE = 6;
const SECONDS = 90;

export default {
  id: 'M',
  mount(el, round, ctx, done) {
    const rec = recorder('M');
    const { grid, placed } = wordSearch(round.words.map(w => w.en), SIZE, ctx.rng);
    const targets = placed.map(p => ({ ...p, word: round.words.find(w => w.en === p.en), found: false }));
    let alive = true, finished = false, start = null, sel = [];
    const timers = [];

    const bar = topBar(ctx, { right: `⏱ ${SECONDS}` });
    const cellEls = grid.map((row, r) => row.map((ch, c) => h('div', { class: 'ws-cell', 'data-r': r, 'data-c': c }, ch)));
    const gridEl = h('div', { class: 'ws-grid', style: { gridTemplateColumns: `repeat(${SIZE}, 1fr)` } }, cellEls.flat());
    targets.forEach(t => { t.chip = h('span', { class: 'chip' }, (t.word?.ko || [])[0] || t.en); });
    el.append(bar.el,
      h('div', { class: 'q-sub' }, '뜻을 보고 영어 단어를 찾아 손가락으로 쭉 그어 봐! (가로·세로)'),
      gridEl,
      h('div', { class: 'center ls-chips' }, targets.map(t => t.chip)));

    const cellAt = (x, y) => {
      const t = document.elementFromPoint(x, y)?.closest?.('.ws-cell');
      if (!t || !gridEl.contains(t)) return null;
      return [Number(t.dataset.r), Number(t.dataset.c)];
    };
    const paintSel = () => {
      cellEls.flat().forEach(c => c.classList.remove('sel'));
      sel.forEach(([r, c]) => cellEls[r][c].classList.add('sel'));
    };

    const onDown = e => {
      if (finished) return;
      const p = cellAt(e.clientX, e.clientY);
      if (!p) return;
      e.preventDefault();
      gridEl.setPointerCapture?.(e.pointerId);
      start = p;
      sel = [p];
      paintSel();
    };
    const onMove = e => {
      if (!start || finished) return;
      const p = cellAt(e.clientX, e.clientY);
      if (!p) return;
      const next = lineCells(start, p);
      if (next.length !== sel.length || !next.every((q, i) => q[0] === sel[i][0] && q[1] === sel[i][1])) {
        sel = next;
        paintSel();
      }
    };
    const onUp = () => {
      if (!start) return;
      const chosen = sel;
      start = null;
      sel = [];
      paintSel();
      if (finished || chosen.length < 2) return;
      const hit = targets.find(t => !t.found && matchesPlaced(chosen, t.cells));
      if (hit) {
        hit.found = true;
        hit.cells.forEach(([r, c]) => cellEls[r][c].classList.add('found'));
        hit.chip.classList.add('done');
        hit.chip.textContent = `${hit.chip.textContent} = ${hit.en}`;
        ctx.sfx.play('ok');
        if (ctx.hasVoice) ctx.speak(hit.en);
        const n = targets.filter(t => t.found).length;
        bar.setProgress(n / targets.length);
        if (n === targets.length) finish();
      } else {
        ctx.sfx.play('bad');
        gridEl.classList.remove('shake');
        void gridEl.offsetWidth;
        gridEl.classList.add('shake');
      }
    };
    gridEl.addEventListener('pointerdown', onDown);
    gridEl.addEventListener('pointermove', onMove);
    gridEl.addEventListener('pointerup', onUp);
    gridEl.addEventListener('pointercancel', onUp);

    const clock = timer(SECONDS, left => bar.setRight(`⏱ ${left}`), () => finish());

    async function finish() {
      if (finished) return;
      finished = true;
      clock.stop();
      targets.forEach(t => { if (t.word) rec.answer(t.word.key, t.found); });
      const missed = targets.filter(t => !t.found);
      missed.forEach(t => t.cells.forEach(([r, c]) => cellEls[r][c].classList.add('ls-missed')));
      await feedback(ctx, !missed.length, missed.map(t => t.en).join(', '), { ms: missed.length ? 2200 : 900 });
      if (!alive) return;
      done(rec.result());
    }

    if (!targets.length) timers.push(setTimeout(() => alive && finish(), 0));

    return () => {
      alive = false;
      clock.stop();
      timers.forEach(clearTimeout);
      gridEl.removeEventListener('pointerdown', onDown);
      gridEl.removeEventListener('pointermove', onMove);
      gridEl.removeEventListener('pointerup', onUp);
      gridEl.removeEventListener('pointercancel', onUp);
      ctx.stopSpeaking();
    };
  },
};
