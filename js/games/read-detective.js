// DT 고양이 탐정 — 영어 단서를 읽고 아닌 사람을 눌러 지운다. 한 명이 남으면 범인으로 지목한다
// 뜻을 보거나 두 번째에 맞히면 힌트(0.5점). 틀리면 어느 단서와 안 맞는지 알려 주고 한 번 더.
import { h, topBar, speakBtn, feedback, recorder } from './kit.js';
import { fits } from '../core/detective.js';
import { suspectSvg } from '../ui/suspect-art.js';

export default {
  id: 'DT',
  mount(el, round, ctx, done) {
    const rec = recorder('DT');
    const cases = round.words, n = cases.length;
    let i = 0, alive = true;
    const bar = topBar(ctx, { right: `1/${n}` });
    const body = h('div', { class: 'qz-body' });
    el.append(bar.el, body);

    function show() {
      if (!alive) return;
      if (i >= n) { bar.setProgress(1); done(rec.result()); return; }
      bar.setProgress(i / n);
      bar.setRight(`${i + 1}/${n}`);
      const c = cases[i];
      const out = new Set();
      let shown = 1, tries = 2, peeked = false, locked = false;

      const rows = c.clues.map((clue, k) => {
        const ko = h('small', { class: 'dt-ko', hidden: true }, clue.ko);
        const mean = h('button', { class: 'dt-mean', 'aria-label': `단서 ${k + 1} 뜻 보기`, onclick: () => { peeked = true; ko.hidden = false; mean.disabled = true; } }, '뜻');
        const row = h('li', { class: 'dt-clue', hidden: k > 0 }, h('b', { class: 'dt-no' }, String(k + 1)), h('div', { class: 'dt-text' }, h('span', {}, clue.en), ko), speakBtn(ctx, clue.en), mean);
        return { row, open() { ko.hidden = false; mean.disabled = true; } };
      });
      const more = h('button', { class: 'btn dt-more', onclick: nextClue }, `🔍 다음 단서 (1/${rows.length})`);
      const people = c.suspects.map(s => {
        const btn = h('button', { class: 'dt-one', onclick: () => toggle(s.name) }, h('span', { class: 'dt-art', html: suspectSvg(s) }), h('b', {}, s.name));
        return { s, btn };
      });
      const line = h('div', { class: `dt-line n${people.length}` }, people.map(p => p.btn));
      const act = h('button', { class: 'btn btn-primary dt-act', onclick: accuse });
      const storyKo = h('span', {}, c.storyKo);
      const note = h('div', { class: 'dt-note', role: 'status' });
      body.replaceChildren(
        h('div', { class: 'dt-case' }, h('span', { class: 'dt-emoji' }, c.emoji), h('div', {}, h('small', {}, round.rank || '탐정'), h('b', {}, c.en), storyKo)),
        h('ol', { class: 'dt-clues' }, rows.map(r => r.row)), more, line, note, act);
      draw();
      ctx.say(c.clues[0].en);

      function draw() {
        for (const { s, btn } of people) {
          btn.classList.toggle('out', out.has(s.name));
          btn.setAttribute('aria-pressed', String(out.has(s.name)));
          btn.setAttribute('aria-label', `${s.name}${out.has(s.name) ? ', 지움' : ''}`);
        }
        const left = people.filter(p => !out.has(p.s.name));
        const ready = left.length === 1 && shown === rows.length;
        act.disabled = !ready;
        act.textContent = ready ? `범인은 ${left[0].s.name}!` : left.length === 1 ? '단서를 끝까지 읽어 봐' : `아닌 사람을 지워 봐 · ${left.length}명 남음`;
      }

      function toggle(name) {
        if (locked) return;
        note.textContent = '';
        if (out.has(name)) out.delete(name);
        else if (out.size < people.length - 1) out.add(name);
        else note.textContent = '한 명은 남겨야 해. 지운 사람을 다시 누르면 돌아와';
        draw();
      }

      function nextClue() {
        if (locked) return;
        rows[shown].row.hidden = false;
        storyKo.hidden = true; // 단서가 늘어나는 만큼 자리를 비운다
        ctx.say(c.clues[shown].en);
        shown += 1;
        more.textContent = `🔍 다음 단서 (${shown}/${rows.length})`;
        more.hidden = shown === rows.length;
        draw();
      }

      async function accuse() {
        if (locked || !alive) return;
        const { s } = people.find(p => !out.has(p.s.name));
        const ok = s.name === c.thief.name;
        if (!ok && tries > 1) {
          tries -= 1;
          // 어느 단서와 안 맞는지만 알려 주고, 지운 사람은 처음부터 다시
          const k = c.clues.findIndex(clue => !fits(clue, s, c.suspects));
          rows.forEach((r, j) => r.row.classList.toggle('miss', j === k));
          out.clear();
          out.add(s.name);
          ctx.sfx.play('bad');
          note.textContent = `${k + 1}번 단서와 안 맞아! ${s.name} 말고 다시 찾아보자`;
          draw();
          return;
        }
        locked = true;
        act.disabled = true;
        rows.forEach(r => { r.row.classList.remove('miss'); r.open(); });
        people.forEach(p => { p.btn.disabled = true; p.btn.classList.toggle('out', p.s.name !== c.thief.name); p.btn.classList.toggle('caught', p.s.name === c.thief.name); });
        act.hidden = true; // 아래에서 올라오는 정답 띠에 대사가 가리지 않게
        note.classList.toggle('won', ok);
        note.textContent = ok ? `${c.thief.name}: “Oh no! You found me!”` : `${c.thief.name}: “Ha ha! You missed me!”`;
        ctx.say(ok ? 'Oh no! You found me!' : 'Ha ha! You missed me!');
        rec.answer(c.key, ok, ok && (peeked || tries < 2) ? { hint: true } : {});
        await feedback(ctx, ok, `범인은 ${c.thief.name}`, { ms: ok ? 2200 : 5000, cat: ok ? '' : '단서를 하나씩 다시 읽으면서 범인을 살펴봐!' });
        if (!alive) return;
        i += 1;
        show();
      }
    }

    show();
    return () => { alive = false; ctx.stopSpeaking(); };
  },
};
