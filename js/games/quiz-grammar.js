// 문법 퀴즈 공통(시제 QT, 조동사 X, 비교급 QC, 의문사 QW, 전치사 QP, to·ing QG, 접속사 QJ) — 빈칸에 알맞은 말 고르기, 또는 문장 속 그 말의 뜻 고르기. 문제는 core/grammar.js가 만든다
//   boss: 문법 보스전(XB, WB, PB) — 같은 문제를 하트 3개로. 다 틀리기 전에 끝까지 풀면 보스를 물리친다
import { h, topBar, speakBtn, feedback, recorder, learnCard, sleep } from './kit.js';
import { grammarMixUp, BOSS_HEARTS } from '../core/grammar-sets.js';
import { bossSvg } from '../ui/map-art.js';

export const makeGrammarQuiz = (id, { boss = false } = {}) => ({
  id,
  mount(el, round, ctx, done) {
    const rec = recorder(id);
    const qs = round.words;
    const n = qs.length;
    let i = 0, alive = true, hearts = BOSS_HEARTS, hp = 100;
    const bar = topBar(ctx, { right: `1/${n}` });
    const body = h('div', { class: 'qz-body' });
    // 보스전: 위쪽에 보스와 HP, 하트
    const hpFill = h('i', { style: { width: '100%' } });
    const hpText = h('span', { class: 'qz-hp-text' }, 'HP 100');
    const heartsEl = h('div', { class: 'gb-hearts', 'aria-label': `하트 ${hearts}개` });
    const bossEl = h('div', { class: 'qz-boss', html: bossSvg(round.bossScene || 0) });
    const arena = boss ? h('div', { class: 'qz-arena' }, h('div', { class: 'qz-hp' }, hpFill, hpText), heartsEl, bossEl) : null;
    const drawHearts = () => {
      heartsEl.replaceChildren(...Array.from({ length: BOSS_HEARTS }, (_, k) => h('span', { class: k < hearts ? 'on' : '' }, k < hearts ? '❤️' : '🤍')));
      heartsEl.setAttribute('aria-label', `하트 ${hearts}개`);
    };
    if (boss) drawHearts();
    el.append(...[bar.el, arena, body].filter(Boolean));

    function show() {
      if (!alive) return;
      if (i >= n) { bar.setProgress(1); return boss ? finish(true) : done(rec.result()); }
      bar.setProgress(i / n);
      bar.setRight(`${i + 1}/${n}`);
      const q = qs[i];
      // 처음 보는 뜻이면 배우기 카드부터(한 번만, 보스전은 없음)
      if (!boss && q.intro && !q.learned) { q.learned = true; learnCard(body, ctx, q).then(show); return; }
      const fill = q.type === 'fill';
      const blank = h('span', { class: fill ? 'qz-blank' : 'qz-blank ok' }, fill ? '____' : q.word);
      const prompt = fill
        ? h('div', { class: 'qz-prompt' },
            h('div', { class: 'q-sub' }, '빈칸에 알맞은 말은?'),
            h('div', { class: 'qz-sentence' }, q.before, blank, q.after),
            h('div', { class: 'qz-exko' }, q.exKo))
        : h('div', { class: 'qz-prompt' },
            h('div', { class: 'q-sub' }, `여기서 ‘${q.word}’는 무슨 뜻일까?`),
            h('div', { class: 'qz-row' }, h('div', { class: 'qz-sentence' }, q.before, blank, q.after), speakBtn(ctx, q.ex)));
      let locked = false;
      const buttons = q.options.map(text => h('button', { class: 'btn', onclick: () => pick(text) }, text));
      body.replaceChildren(prompt, h('div', { class: 'choices' }, buttons));
      if (!fill) ctx.say(q.ex);

      async function pick(text) {
        if (locked || !alive) return;
        locked = true;
        const ok = text === q.right;
        buttons.forEach(b => {
          if (b.textContent === q.right) b.classList.add('is-ok');
          else if (b.textContent === text) b.classList.add('is-bad');
        });
        if (fill) { blank.textContent = q.right; blank.classList.add(ok ? 'ok' : 'bad'); }
        rec.answer(q.key, ok);
        ctx.say(q.ex);
        if (boss) ok ? hit() : loseHeart();
        // 틀렸을 때는 문장 뜻까지 보여 주고, 냥이가 무엇과 헷갈렸는지 짚어 준다
        const note = fill ? `${q.right} = ${q.meaning}` : `${q.ex} → ${q.exKo}`;
        await feedback(ctx, ok, note, { ms: ok ? (boss ? 900 : 1400) : 4500, cat: ok ? '' : grammarMixUp(id, q, text) });
        if (!alive) return;
        if (boss && hearts <= 0) return finish(false);
        i += 1;
        show();
      }
    }

    function hit() {
      hp = Math.max(0, Math.round(100 - ((rec.answers.filter(a => a.correct).length) * 100) / n));
      hpFill.style.width = `${hp}%`;
      hpFill.classList.toggle('low', hp <= 30);
      hpText.textContent = `HP ${hp}`;
      restart(bossEl, 'hit');
    }
    function loseHeart() {
      hearts -= 1;
      drawHearts();
      restart(heartsEl, 'shake');
    }

    async function finish(win) {
      if (!alive) return;
      body.replaceChildren(h('div', { class: `qz-boss-msg ${win ? 'win pop' : 'lose'}` },
        win ? '보스를 물리쳤어! 🎉' : '하트가 다 떨어졌어! 다시 도전하자 💪'));
      if (win) { ctx.sfx.play('win'); ctx.sfx.vibrate(120); bossEl.classList.add('dead'); }
      else ctx.sfx.play('bad');
      await sleep(win ? 1600 : 1400);
      if (!alive) return;
      // 이기면 남은 하트가 점수(신기록), 지면 점수 없음, bossWin이 아니라 gbossWin: 주말 보스 보상과 섞이지 않게
      done(rec.result(win ? { gbossWin: true, score: hearts } : { gbossWin: false }));
    }

    show();
    return () => { alive = false; ctx.stopSpeaking(); };
  },
});

function restart(node, cls) {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}
