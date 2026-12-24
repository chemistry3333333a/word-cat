// DT 고양이 탐정 — 영어 단서를 읽고 아닌 사람을 눌러 지운다. 한 명이 남으면 그 사람을 지목한다
// DL 듣기 탐정 — 같은 놀이를 글자 없이 귀로 푼다. 글자를 보면 힌트
// 뜻을 보거나 두 번째에 맞히면 힌트(0.5점). 틀리면 어느 단서와 안 맞는지 알려 주고 한 번 더.
import { h, topBar, speakBtn, feedback, recorder } from './kit.js';
import { fits } from '../core/detective.js';
import { suspectSvg } from '../ui/suspect-art.js';

export const makeDetective = (id, { listen = false } = {}) => ({
  id,
  mount(el, round, ctx, done) {
    const rec = recorder(id);
    const cases = round.words, n = cases.length;
    let i = 0, alive = true, turn = 0;

    // 듣기에서는 자동 읽기 설정과 상관없이 들려준다. 여러 문장은 이어서, 새로 누르면 앞의 것은 그만둔다
    async function tell(...lines) {
      if (!listen) { ctx.say(lines.at(-1)); return; }
      const mine = ++turn;
      for (const text of lines) {
        if (!alive || mine !== turn) return;
        await ctx.speak(text, { rate: .85 });
      }
    }
    const hear = (text, rate) => { turn += 1; ctx.speak(text, { rate }); };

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
        const en = h('span', { hidden: listen }, clue.en);
        const ko = h('small', { class: 'dt-ko', hidden: true }, clue.ko);
        // 읽기: 뜻만 가려 둔다. 듣기: 처음 누르면 글자, 한 번 더 누르면 뜻
        const mean = h('button', { class: 'dt-mean', onclick: () => { peeked = true; if (en.hidden) en.hidden = false; else ko.hidden = false; label(); } });
        const wave = listen ? h('span', { class: 'dt-wave' }, '잘 들어 봐') : null;
        const label = () => {
          const what = en.hidden ? '글자' : '뜻';
          mean.textContent = what;
          mean.setAttribute('aria-label', `단서 ${k + 1} ${what} 보기`);
          mean.disabled = !ko.hidden;
          if (wave) wave.hidden = !en.hidden;
        };
        label();
        const sound = listen
          ? [h('button', { class: 'speak-btn', 'aria-label': `단서 ${k + 1} 다시 듣기`, onclick: () => hear(clue.en, .85) }, '🔊'), h('button', { class: 'speak-btn', 'aria-label': `단서 ${k + 1} 천천히 듣기`, onclick: () => hear(clue.en, .55) }, '🐢')]
          : [speakBtn(ctx, clue.en)];
        const row = h('li', { class: 'dt-clue', hidden: k > 0 }, h('b', { class: 'dt-no' }, String(k + 1)), h('div', { class: 'dt-text' }, wave, en, ko), ...sound, mean);
        return { row, open() { en.hidden = false; ko.hidden = false; label(); row.classList.add('told'); }, read() { en.hidden = false; label(); } };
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
        h('div', { class: 'dt-case' }, h('span', { class: 'dt-emoji' }, c.emoji), h('div', {}, h('small', {}, `${round.rank || '탐정'} · ${c.role.name}`), h('b', { hidden: listen }, c.en), storyKo)),
        h('ol', { class: 'dt-clues' }, rows.map(r => r.row)), more, line, note, act);
      draw();
      tell(c.en, c.clues[0].en);

      function draw() {
        for (const { s, btn } of people) {
          btn.classList.toggle('out', out.has(s.name));
          btn.setAttribute('aria-pressed', String(out.has(s.name)));
          btn.setAttribute('aria-label', `${s.name}${out.has(s.name) ? ', 지움' : ''}`);
        }
        const left = people.filter(p => !out.has(p.s.name));
        const ready = left.length === 1 && shown === rows.length;
        act.disabled = !ready;
        act.textContent = ready ? `${c.role.topic} ${left[0].s.name}!` : left.length === 1 ? `단서를 끝까지 ${listen ? '들어' : '읽어'} 봐` : `아닌 사람을 지워 봐 · ${left.length}명 남음`;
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
        storyKo.hidden = !listen; // 단서가 늘어나는 만큼 자리를 비운다
        tell(c.clues[shown].en);
        shown += 1;
        more.textContent = `🔍 다음 단서 (${shown}/${rows.length})`;
        more.hidden = shown === rows.length;
        draw();
      }

      async function accuse() {
        if (locked || !alive) return;
        const { s } = people.find(p => !out.has(p.s.name));
        const ok = s.name === c.target.name;
        if (!ok && tries > 1) {
          tries -= 1;
          // 어느 단서와 안 맞는지만 알려 주고, 지운 사람은 처음부터 다시
          const k = c.clues.findIndex(clue => !fits(clue, s, c.suspects));
          rows.forEach((r, j) => r.row.classList.toggle('miss', j === k));
          if (listen) rows[k].read(); // 잘못 들은 단서는 글자로 보여 준다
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
        people.forEach(p => { p.btn.disabled = true; p.btn.classList.toggle('out', p.s.name !== c.target.name); p.btn.classList.toggle('caught', p.s.name === c.target.name); });
        act.hidden = true; // 아래에서 올라오는 정답 띠에 대사가 가리지 않게
        note.classList.toggle('won', ok);
        note.textContent = ok ? `${c.target.name}: “${c.role.win}”` : `${c.target.name}: “${c.role.miss}”`;
        turn += 1;
        ctx.say(ok ? c.role.win : c.role.miss);
        rec.answer(c.key, ok, ok && (peeked || tries < 2) ? { hint: true } : {});
        await feedback(ctx, ok, c.ko[0], { ms: 2200, wait: true, cat: ok ? '' : '단서를 하나씩 다시 읽으면서 그림을 살펴봐!' });
        if (!alive) return;
        i += 1;
        show();
      }
    }

    show();
    return () => { alive = false; ctx.stopSpeaking(); };
  },
});
