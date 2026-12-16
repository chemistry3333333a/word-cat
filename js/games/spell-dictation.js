// F 받아쓰기: 발음을 듣고 철자 입력. 🐢 천천히, 💡 힌트(첫 글자 → 글자 수). 음성 없으면 뜻을 보여 준다.
import { h, topBar, feedback, recorder } from './kit.js';
import { checkSpelling } from '../core/choices.js';

// 힌트 문자열: level 1 = 첫 글자, level 2 = 첫 글자 + 나머지 글자 수만큼 밑줄(공백은 유지)
export function dictationHint(en, level) {
  const s = String(en).trim();
  if (level <= 0 || !s) return '';
  if (level === 1) return `${s[0]}…`;
  return [...s].map((ch, i) => (i === 0 ? ch : ch === ' ' ? ' ' : /[a-z]/i.test(ch) ? '_' : ch)).join(' ');
}

export default {
  id: 'F',
  mount(el, round, ctx, done) {
    const rec = recorder('F');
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
      let hintLevel = 0, locked = false;

      const hintEl = h('div', { class: 'ls-hint' });
      const input = h('input', {
        class: 'text-input', type: 'text', inputmode: 'text', enterkeyhint: 'done',
        autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false',
        placeholder: '들은 단어를 써 봐', 'aria-label': '정답 입력',
      });
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });

      const hintBtn = h('button', { class: 'btn btn-gold grow', onclick: () => {
        if (locked || hintLevel >= 2) return;
        hintLevel += 1;
        hintEl.textContent = dictationHint(w.en, hintLevel);
        if (hintLevel >= 2) hintBtn.disabled = true;
        ctx.sfx.play('tap');
        input.focus();
      } }, '💡 힌트');

      const voiceRow = ctx.hasVoice
        ? h('div', { class: 'row ls-center-row' },
          h('button', { class: 'speak-btn ls-speak-big', 'aria-label': '다시 듣기', onclick: () => { ctx.speak(w.en); input.focus(); } }, '🔊'),
          h('button', { class: 'btn btn-info', onclick: () => { ctx.speak(w.en, { rate: 0.6 }); input.focus(); } }, '🐢 천천히'))
        : null;

      const meaningEl = h('div', { class: 'meaning center' }, (w.ko || []).join(', '));
      if (ctx.hasVoice) meaningEl.classList.add('ls-hidden');

      async function submit() {
        if (locked) return;
        const val = input.value;
        if (!val.trim()) { input.focus(); return; }
        locked = true;
        input.disabled = true;
        const ok = checkSpelling(val, w.en);
        rec.answer(w.key, ok, hintLevel > 0 ? { hint: true } : {});
        input.classList.add(ok ? 'ls-ok' : 'ls-bad');
        meaningEl.classList.remove('ls-hidden');
        if (!ok) input.classList.add('shake');
        await feedback(ctx, ok, w.en);
        if (!alive) return;
        idx += 1;
        later(next, 50);
      }

      body.replaceChildren(...[
        h('div', { class: 'q-sub' }, ctx.hasVoice ? '잘 듣고 영어로 써 봐! ✏️' : '뜻을 보고 영어로 써 봐! ✏️'),
        voiceRow,
        meaningEl,
        hintEl,
        input,
        h('div', { class: 'row' }, hintBtn,
          h('button', { class: 'btn btn-primary grow', onclick: submit }, '확인'))].filter(Boolean));

      input.focus();
      if (ctx.hasVoice) later(() => ctx.speak(w.en), 300);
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
