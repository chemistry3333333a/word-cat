// O 문장 듣고 뜻 — 영어 예문을 듣고 알맞은 우리말 해석 고르기 (4지선다)
// 👀 글자 보기를 누르고 맞히면 힌트(0.5점)로 기록한다.
import { h, topBar, feedback, recorder } from './kit.js';
import { sentenceChoices } from '../core/choices.js';

const koText = w => (w.ko || []).map(s => s.trim()).filter(Boolean).slice(0, 2).join(', ');
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 예문에서 표제어를 굵게 표시한 노드들
function highlighted(ex, en) {
  const first = en.trim().split(' ')[0];
  const parts = ex.split(new RegExp(`\\b(${escapeRe(first)}\\w*)\\b`, 'i'));
  return parts.map((p, i) => (i % 2 ? h('b', { class: 'ls-hl' }, p) : p));
}

export default {
  id: 'O',
  mount(el, round, ctx, done) {
    const rec = recorder('O');
    const words = round.words;
    const n = words.length;
    let i = 0, alive = true;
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
      const opts = sentenceChoices(w, round.pool, 4, ctx.rng);
      let locked = false, peeked = false;

      const play = rate => ctx.speak(w.ex, { rate });
      const text = h('div', { class: 'ls-text hidden' }, '👀 글자를 보면 힌트로 기록돼');
      const peekBtn = h('button', {
        class: 'btn btn-small', onclick: () => {
          if (locked || peeked) return;
          peeked = true;
          text.replaceChildren(...highlighted(w.ex, w.en));
          text.classList.remove('hidden');
          peekBtn.disabled = true;
        },
      }, '👀 글자 보기');
      const prompt = h('div', { class: 'qz-prompt ls-prompt' },
        h('div', { class: 'q-sub' }, '잘 듣고 알맞은 뜻을 골라 봐!'),
        h('button', { class: 'ls-play', 'aria-label': '다시 듣기', onclick: () => play(0.9) }, '🔊'),
        h('div', { class: 'row ls-tools' },
          h('button', { class: 'btn btn-small', onclick: () => play(0.6) }, '🐢 천천히'),
          peekBtn),
        text);
      const buttons = opts.map(t => h('button', { class: 'btn ls-choice', onclick: () => pick(t) }, t));
      body.replaceChildren(prompt, h('div', { class: 'choices' }, buttons));
      later(() => play(0.9), 250);

      async function pick(t) {
        if (locked || !alive) return;
        locked = true;
        const ok = t === w.exKo.trim();
        buttons.forEach(b => {
          if (b.textContent === w.exKo.trim()) b.classList.add('is-ok');
          else if (b.textContent === t) b.classList.add('is-bad');
        });
        rec.answer(w.key, ok, peeked && ok ? { hint: true } : {});
        // 정답 공개: 영어 문장 + 핵심 단어 뜻
        text.replaceChildren(...highlighted(w.ex, w.en), h('div', { class: 'ls-word' }, `${w.en} = ${koText(w)}`));
        text.classList.remove('hidden');
        peekBtn.disabled = true;
        ctx.say(w.ex);
        await feedback(ctx, ok, w.exKo, { ms: ok ? 1600 : 2200 });
        if (!alive) return;
        i += 1;
        show();
      }
    }

    show();
    return () => { alive = false; timers.forEach(clearTimeout); ctx.stopSpeaking(); };
  },
};
