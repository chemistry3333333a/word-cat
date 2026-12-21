// Z 한꺼번에 훑기: 새 단어를 한 화면에 늘어놓고 '모르는 것만' 누른다 → 안다고 한 단어 중 몇 개를 바로 확인
//   확인을 다 맞히면 나머지는 아는 단어로 넘기고(7일 뒤 복습에서 다시 확인), 하나라도 틀리면 확인 못 한 단어는 다음에 다시 나온다
import { h, topBar, speakBtn, feedback, recorder } from './kit.js';
import { makeChoices, shuffle } from '../core/choices.js';

export const CHECKS = 3;

// 아이가 고른 결과 → 기록할 답(순수 함수, 테스트용)
//   unknown: 모른다고 누른 단어 키, checks: [{ key, ok }], claimed: 안다고 한 단어 키 전부
export function skimAnswers({ unknown, checks, claimed }) {
  const out = [];
  const learn = key => { out.push({ key, correct: true, kind: 'confused' }); out.push({ key, correct: true, kind: 'answer' }); };
  unknown.forEach(learn);
  const allRight = checks.every(c => c.ok);
  const checked = new Set(checks.map(c => c.key));
  for (const c of checks) c.ok ? out.push({ key: c.key, correct: true, kind: 'known' }) : learn(c.key);
  if (allRight) for (const key of claimed) if (!checked.has(key)) out.push({ key, correct: true, kind: 'known' });
  return { answers: out, allRight };
}

export default {
  id: 'Z',
  mount(el, round, ctx, done) {
    const rec = recorder('Z');
    const words = round.words;
    const unknown = new Set();
    let alive = true;
    const bar = topBar(ctx, { right: `${words.length}단어` });
    const body = h('div', { class: 'qz-body' });
    el.append(bar.el, body);

    // 1) 모르는 단어 고르기
    const chips = words.map(w => {
      const meaning = h('small', { class: 'sk-ko' }, (w.ko || []).join(', '));
      const chip = h('button', { class: 'sk-chip', 'aria-pressed': 'false', onclick: () => {
        const on = !unknown.has(w.key);
        on ? unknown.add(w.key) : unknown.delete(w.key);
        chip.classList.toggle('on', on);
        chip.setAttribute('aria-pressed', String(on));
        ctx.sfx.play('tap');
        if (on) ctx.say(w.en);
        count.textContent = `모르는 단어 ${unknown.size}개`;
      } }, h('b', {}, w.en), meaning);
      return chip;
    });
    const count = h('div', { class: 'q-sub' }, '모르는 단어 0개');
    body.append(
      h('div', { class: 'qz-prompt' },
        h('div', { class: 'q-sub' }, '뜻을 모르는 단어만 눌러 줘 👆'),
        h('div', { class: 'muted sk-help' }, '누르면 뜻이 보여. 안 누른 단어는 아는 단어로 넘기기 전에 몇 개만 확인할게!')),
      h('div', { class: 'sk-grid' }, chips),
      count,
      h('button', { class: 'btn btn-primary', onclick: check }, '다 골랐어!'));

    // 2) 안다고 한 단어 중 몇 개 확인
    async function check() {
      const claimed = words.filter(w => !unknown.has(w.key));
      const picks = shuffle(claimed, ctx.rng).slice(0, CHECKS);
      const checks = [];
      for (let i = 0; i < picks.length && alive; i++) {
        const w = picks[i];
        bar.setProgress(i / picks.length);
        bar.setRight(`확인 ${i + 1}/${picks.length}`);
        const right = w.ko[0];
        const ok = await new Promise(resolve => {
          let locked = false;
          const pick = (text, btn) => {
            if (locked) return;
            locked = true;
            const good = text === right;
            buttons.forEach(b => { if (b.textContent === right) b.classList.add('is-ok'); });
            if (btn && !good) btn.classList.add('is-bad');
            resolve(good);
          };
          const buttons = makeChoices(w, round.pool, 4, 'ko', ctx.rng).map(t => { const b = h('button', { class: 'btn', onclick: () => pick(t, b) }, t); return b; });
          body.replaceChildren(
            h('div', { class: 'qz-prompt' }, h('div', { class: 'q-sub' }, '정말 아는지 확인! 뜻은?'),
              h('div', { class: 'qz-row' }, h('div', { class: 'q-word' }, w.en), speakBtn(ctx, w.en))),
            h('div', { class: 'choices' }, buttons),
            h('button', { class: 'btn pl-skip', onclick: () => pick(null) }, '사실 몰라요 🤔'));
          ctx.say(w.en);
        });
        if (!alive) return;
        checks.push({ key: w.key, ok });
        await feedback(ctx, ok, `${w.en} = ${right}`, { ms: ok ? 700 : 2200 });
      }
      if (!alive) return;
      const { answers, allRight } = skimAnswers({ unknown: [...unknown], checks, claimed: claimed.map(w => w.key) });
      for (const a of answers) a.kind === 'answer' ? rec.answer(a.key, true) : rec.mark(a.key, a.kind);
      const skipped = answers.filter(a => a.kind === 'known').length;
      bar.setProgress(1);
      body.replaceChildren(h('div', { class: 'qz-prompt pl-intro' },
        h('h2', {}, allRight ? '좋아, 확인 끝! 😎' : '몇 개는 아직 헷갈리나 봐 🤔'),
        h('p', {}, `아는 단어로 넘긴 단어 ${skipped}개 · 새로 배울 단어 ${answers.filter(a => a.kind === 'answer').length}개`),
        allRight ? null : h('p', { class: 'muted' }, '확인 못 한 단어는 다음에 다시 보여 줄게.')),
        h('button', { class: 'btn btn-primary', onclick: () => done(rec.result()) }, '계속'));
    }

    return () => { alive = false; ctx.stopSpeaking(); };
  },
};
