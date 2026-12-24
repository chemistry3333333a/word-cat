// 문장 만들기 공통 화면 — 단어 조각을 누르거나 끌어다 놓아 문장 완성
//   listen:   true면 문장을 먼저 들려준다(Q). false면 우리말 해석만 보고 만든다(R, S).
//   preplace: 첫 조각을 미리 놓아 준다(쉬움).
//   decoys:   문장에 없는 헷갈리는 조각 수(어려움).
// 놓은 조각 수가 문장 길이와 같아지면 확인 단추가 켜진다(그 전까지 순서를 바꿀 수 있다). 틀리면 틀린 자리 표시 + 정답 문장(아래 띠), '다음'을 눌러야 넘어간다.
import { h, topBar, feedback, recorder, listenControls, learnCard } from './kit.js';
import { sentenceTokens, buildTiles, checkOrder, decoyWords, shuffle } from '../core/choices.js';

// 손가락 위치(x, y)에 놓으면 몇 번째가 되는지. rects = 놓인 조각들의 자리(여러 줄일 수 있다)
export function dropIndex(rects, x, y) {
  return rects.filter(r => r.bottom <= y || (r.top <= y && (r.left + r.right) / 2 < x)).length;
}

// 조각을 index 자리로 옮기거나 끼운다. index가 null이면 뺀다. 앞의 fixed개는 움직이지 않는다
export function dropTile(picked, tile, index, fixed = 0) {
  const rest = picked.filter(t => t !== tile);
  if (index !== null) rest.splice(Math.max(fixed, index), 0, tile);
  return rest;
}

const DRAG_START = 8; // 이만큼(px) 움직이면 누르기가 아니라 끌기

export function makeBuildGame({ id, listen = false, preplace = false, decoys = 0 }) {
  return {
    id,
    mount(el, round, ctx, done) {
      const rec = recorder(id);
      const words = round.words;
      const n = words.length;
      let i = 0, alive = true, stopDrag = () => {};
      const timers = [];
      const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
      const bar = topBar(ctx, { right: `1/${n}` });
      const body = h('div', { class: 'qz-body' });
      el.append(bar.el, body);

      function show() {
        if (!alive) return;
        if (i >= n) { bar.setProgress(1); done(rec.result()); return; }
        bar.setProgress(i / n);
        bar.setRight(`${i + 1}/${n}`);
        const w = words[i];
        // 문법 문장 만들기: 처음 보는 뜻이면 배우기 카드부터(한 번만)
        if (w.intro && !w.learned) { w.learned = true; learnCard(body, ctx, w).then(show); return; }
        const tokens = sentenceTokens(w.ex);
        // 문제가 자기 헷갈리는 조각을 갖고 오면 그걸 쓴다(조동사 문장 만들기)
        const extra = !decoys ? [] : w.decoys ? w.decoys.slice(0, decoys) : decoyWords(tokens, round.pool, decoys, ctx.rng);
        const fixed = preplace ? 1 : 0; // 미리 놓은 조각 수(되돌릴 수 없음)
        const rest = buildTiles(tokens.slice(fixed), ctx.rng);
        const tiles = shuffle(rest.concat(extra), ctx.rng).map((text, k) => ({ id: k, text, placed: false }));
        let picked = tokens.slice(0, fixed).map(text => ({ text, fixed: true }));
        let locked = false, droppedAt = -1e9;
        const full = () => picked.length === tokens.length;

        const answerRow = h('div', { class: 'lb-answer' });
        const poolRow = h('div', { class: 'lb-pool' });
        const resetBtn = h('button', {
          class: 'btn btn-small', onclick: () => {
            if (locked) return;
            stopDrag();
            picked.splice(fixed);
            tiles.forEach(t => (t.placed = false));
            draw();
          },
        }, '↩️ 다시');
        const checkBtn = h('button', { class: 'btn btn-primary lb-check', onclick: () => { if (!locked && full()) check(); } }, '확인');

        function draw() {
          answerRow.replaceChildren(...(picked.length
            ? picked.map((t, k) => h('button', { class: `btn lb-tile in${t.fixed ? ' fixed' : ''}`, onclick: () => unplace(k), onpointerdown: e => grab(e, t) }, t.text))
            : [h('span', { class: 'lb-placeholder' }, '눌러서 놓거나 끌어다 놓아 봐')]));
          poolRow.replaceChildren(...tiles.map(t => h('button', {
            class: `btn lb-tile${t.placed ? ' used' : ''}`, disabled: t.placed, onclick: () => place(t), onpointerdown: e => grab(e, t),
          }, t.text)));
          checkBtn.disabled = locked || !full();
        }
        function place(t) {
          if (locked || t.placed || justDropped()) return;
          if (full()) { refuse(); return; }
          t.placed = true;
          picked.push(t);
          ctx.sfx.play('tap');
          draw();
        }
        function unplace(k) {
          if (locked || picked[k].fixed || justDropped()) return;
          const [t] = picked.splice(k, 1);
          t.placed = false;
          draw();
        }

        // 끌어다 놓은 직후 따라오는 click은 누르기로 치지 않는다
        function justDropped() { return performance.now() - droppedAt < 80; }
        // 자리가 다 찼을 때
        function refuse() {
          answerRow.classList.remove('shake');
          void answerRow.offsetWidth;
          answerRow.classList.add('shake');
        }

        // 끌기: 손가락을 따라다니는 조각(ghost)과 들어갈 빈자리(gap)를 보여 준다
        function grab(e, t) {
          if (locked || t.fixed || (e.button ?? 0) !== 0) return;
          stopDrag();
          const src = e.currentTarget, box = src.getBoundingClientRect(), pid = e.pointerId;
          const canEnter = t.placed || !full();
          let ghost = null, gap = null, index = null;
          const others = () => [...answerRow.querySelectorAll('.lb-tile')].filter(b => b !== src);
          const begin = () => {
            ghost = h('div', { class: 'btn lb-tile lb-ghost', style: { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px` } }, t.text);
            gap = h('span', { class: 'lb-gap', style: { width: `${box.width}px`, height: `${box.height}px` } });
            src.classList.add(t.placed ? 'lb-lifted' : 'lb-away');
            body.append(ghost);
          };
          const move = ev => {
            if (ev.pointerId !== pid) return;
            const dx = ev.clientX - e.clientX, dy = ev.clientY - e.clientY;
            if (!ghost) { if (Math.hypot(dx, dy) < DRAG_START) return; begin(); }
            ghost.style.transform = `translate(${dx}px, ${dy}px) rotate(-3deg) scale(1.06)`;
            const area = answerRow.getBoundingClientRect();
            const inside = canEnter && ev.clientY > area.top - 40 && ev.clientY < area.bottom + 12;
            const next = inside ? Math.max(fixed, dropIndex(others().map(b => b.getBoundingClientRect()), ev.clientX, ev.clientY)) : null;
            if (next === index && (next === null || gap.isConnected)) return;
            index = next;
            if (index === null) gap.remove();
            else answerRow.insertBefore(gap, others()[index] || null);
          };
          const end = () => {
            removeEventListener('pointermove', move);
            removeEventListener('pointerup', up);
            removeEventListener('pointercancel', cancel);
            stopDrag = () => {};
            if (!ghost) return false;
            ghost.remove();
            gap.remove();
            return true;
          };
          const up = ev => {
            if (ev.pointerId !== pid || !end()) return;
            droppedAt = performance.now();
            const area = answerRow.getBoundingClientRect();
            if (!canEnter && ev.clientY < area.bottom + 12) refuse();
            picked = dropTile(picked, t, index, fixed);
            t.placed = index !== null;
            ctx.sfx.play('tap');
            draw();
          };
          const cancel = ev => { if (ev.pointerId === pid && end()) draw(); };
          stopDrag = () => { if (end()) draw(); };
          addEventListener('pointermove', move);
          addEventListener('pointerup', up);
          addEventListener('pointercancel', cancel);
        }

        async function check() {
          locked = true;
          stopDrag();
          checkBtn.disabled = true;
          const ok = checkOrder(picked.map(t => t.text), tokens);
          [...answerRow.children].forEach((b, k) => b.classList.add(picked[k].text === tokens[k] ? 'is-ok' : 'is-bad'));
          rec.answer(w.key, ok);
          // 틀리면 내가 만든 문장과 아래 띠의 정답을 견주어 보게 나머지는 잠깐 숨긴다
          if (!ok) { body.classList.add('lb-review'); answerRow.scrollIntoView({ block: 'nearest' }); }
          ctx.say(w.ex);
          await feedback(ctx, ok, w.ex, { ms: 1800, wait: true, cat: !ok && w.tip ? `냥이 힌트: ${w.tip}` : '' });
          if (!alive) return;
          body.classList.remove('lb-review');
          i += 1;
          show();
        }

        const head = [];
        if (listen) {
          const ctl = listenControls(ctx, w.ex);
          head.push(h('div', { class: 'q-sub' }, '잘 듣고 문장을 만들어 봐!'), ctl.big, h('div', { class: 'row ls-tools' }, ctl.slow, resetBtn));
          later(() => ctl.play(0.9), 250);
        } else {
          head.push(
            h('div', { class: 'q-sub' }, decoys ? '필요 없는 조각도 섞여 있어! 알맞은 조각만 골라 봐' : '조각을 누르거나 끌어서 문장을 만들어 봐!'),
            h('div', { class: 'lb-ko big' }, w.exKo),
            h('div', { class: 'row ls-tools' }, resetBtn));
        }
        body.replaceChildren(
          h('div', { class: 'qz-prompt ls-prompt' }, ...head, listen ? h('div', { class: 'lb-ko' }, `💬 ${w.exKo}`) : null),
          answerRow,
          poolRow,
          checkBtn);
        draw();
      }

      show();
      return () => { alive = false; stopDrag(); timers.forEach(clearTimeout); ctx.stopSpeaking(); };
    },
  };
}
