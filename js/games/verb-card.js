// 동사 카드 — 카드를 눌러 과거형·과거분사를 하나씩 열어 보고 소리로 익힌다. 헷갈리면 뒤에서 다시
import { h, topBar, speakBtn, recorder } from './kit.js';
import { sayTrio } from '../core/verb-map.js';

const LABELS = ['원래 모양', '과거형', '과거분사'];

export default {
  mount(el, round, ctx, done) {
    const rec = recorder('VC');
    const queue = [...round.verbs], total = queue.length, again = new Set();
    let learned = 0, alive = true;
    const bar = topBar(ctx, { right: `0/${total}` });
    const body = h('div', { class: 'qz-body' });
    el.append(bar.el, h('div', { class: 'vb-tip' }, round.tip), body);

    function show() {
      if (!alive) return;
      bar.setProgress(learned / total);
      bar.setRight(`${learned}/${total}`);
      const v = queue.shift();
      if (!v) { done(rec.result()); return; }
      const forms = [v.en, v.past, v.pp], says = sayTrio(v).split(', ');
      let open = 1;
      const cells = forms.map((f, i) => h('div', { class: 'vb-cell' }, h('small', {}, LABELS[i]), h('b', {}, i ? '?' : f)));
      const more = h('div', { class: 'vb-more' });
      const hint = h('button', { class: 'btn btn-primary', onclick: reveal }, '과거형 보기');
      const acts = h('div', { class: 'grid2 one' }, hint);
      body.replaceChildren(h('button', { class: 'vb-card', onclick: reveal },
        h('strong', { class: 'vb-ko' }, v.ko), h('div', { class: 'vb-forms' }, cells), more), acts);
      ctx.say(says[0]);

      function reveal() {
        if (open >= 3) { ctx.say(sayTrio(v)); return; }
        cells[open].querySelector('b').textContent = forms[open];
        cells[open].classList.add('open');
        ctx.sfx.play('tap');
        ctx.say(says[open]);
        open += 1;
        hint.textContent = '과거분사 보기';
        if (open < 3) return;
        const line = x => h('p', {}, x.before, h('b', {}, x.answer), x.after, h('small', {}, x.ko));
        more.replaceChildren(...v.sentences.map(line));
        acts.classList.remove('one');
        acts.replaceChildren(
          h('button', { class: 'btn', onclick: () => next(false) }, '🤔 한 번 더'),
          h('button', { class: 'btn btn-primary', onclick: () => next(true) }, '😎 외웠어!'));
        const sb = speakBtn(ctx, sayTrio(v));
        if (sb) body.append(h('div', { class: 'vb-listen' }, sb, h('span', {}, '세 모양 이어서 듣기')));
      }
      function next(ok) {
        if (!ok && !again.has(v.key)) { again.add(v.key); queue.push(v); show(); return; }
        learned += 1;
        rec.answer(v.key, true);
        ctx.sfx.play('ok');
        show();
      }
    }
    show();
    return () => { alive = false; ctx.stopSpeaking(); };
  },
};
