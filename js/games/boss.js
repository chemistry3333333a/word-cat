// I 오답 보스전 — 이번 주 틀린 단어로 4지선다, 90초 안에 보스 HP 100을 0으로
//   왕 보스(round.king)는 HP가 반이 되면 화가 나서 우리말을 보고 영어를 고르게 한다
import { h, topBar, speakBtn, feedback, recorder, timer, sleep } from './kit.js';
import { makeChoices } from '../core/choices.js';
import { bossSvg } from '../ui/map-art.js';

const ko0 = w => ((w.ko || [])[0] || '').trim();

export default {
  id: 'I',
  mount(el, round, ctx, done) {
    const rec = recorder('I');
    const words = round.words;
    const n = words.length;
    const limit = round.timeLimit || 90;
    const dmg = Math.ceil(100 / Math.max(1, n));
    let rage = false, hp = 100, alive = true, ended = false;
    const answered = new Set(); // 첫 답을 기록한 단어
    const beaten = new Set();   // 맞힌 단어(다시 돌 때 제외)
    let queue = [...words], qi = 0;

    const bar = topBar(ctx, { right: `⏱ ${limit}` });
    const hpFill = h('i', { style: { width: '100%' } });
    const hpText = h('span', { class: 'qz-hp-text' }, 'HP 100');
    const boss = h('div', { class: `qz-boss${round.king ? ' king' : ''}`, html: bossSvg(round.bossScene) });
    const arena = h('div', { class: 'qz-arena' },
      h('div', { class: 'qz-hp' }, hpFill, hpText),
      boss);
    const body = h('div', { class: 'qz-body' });
    el.append(bar.el, arena, body);

    const clock = timer(limit, left => bar.setRight(`⏱ ${Math.max(0, left)}`), () => finish(false));

    function nextWord() {
      if (qi >= queue.length) {
        queue = words.filter(w => !beaten.has(w.key));
        qi = 0;
        if (!queue.length) queue = [...words];
      }
      return queue[qi++];
    }

    function show() {
      if (!alive || ended) return;
      const w = nextWord();
      const right = rage ? w.en : ko0(w);
      const opts = makeChoices(w, round.pool, 4 + Math.min(1, round.extraChoices || 0), rage ? 'en' : 'ko', ctx.rng);
      let locked = false;
      const buttons = opts.map(text => h('button', { class: 'btn', onclick: () => pickAnswer(text) }, text));
      body.replaceChildren(
        rage ? h('div', { class: 'qz-row' }, h('div', { class: 'q-word' }, ko0(w)))
          : h('div', { class: 'qz-row' }, h('div', { class: 'q-word' }, w.en), speakBtn(ctx, w.en)),
        h('div', { class: 'choices' }, buttons));
      if (!rage) ctx.say(w.en);

      async function pickAnswer(text) {
        if (locked || !alive || ended) return;
        locked = true;
        const ok = text === right;
        buttons.forEach(b => {
          if (b.textContent === right) b.classList.add('is-ok');
          else if (b.textContent === text) b.classList.add('is-bad');
        });
        if (!answered.has(w.key)) { answered.add(w.key); rec.answer(w.key, ok); }
        bar.setProgress(answered.size / Math.max(1, n));
        if (ok) {
          beaten.add(w.key);
          hit();
          if (hp <= 0) { finish(true); return; }
          await feedback(ctx, true, '', { ms: 500 });
          if (alive && !ended && round.king && !rage && hp <= 50) await enrage();
        } else {
          restart(el, 'shake');
          await feedback(ctx, false, `${w.en} = ${ko0(w)}`, { ms: 1200 });
        }
        if (!alive || ended) return;
        show();
      }
    }

    async function enrage() {
      rage = true;
      boss.classList.add('rage');
      ctx.sfx.vibrate(80);
      body.replaceChildren(h('div', { class: 'qz-boss-msg lose pop', role: 'status' }, '왕이 화났다! 🔥', h('small', {}, '이제 우리말을 보고 영어를 골라')));
      await sleep(1700);
    }

    function hit() {
      hp = Math.max(0, hp - dmg);
      hpFill.style.width = `${hp}%`;
      hpFill.classList.toggle('low', hp <= 30);
      hpText.textContent = `HP ${hp}`;
      restart(boss, 'hit');
      const pop = h('div', { class: 'qz-dmg' }, `-${dmg}`);
      arena.append(pop);
      setTimeout(() => pop.remove(), 800);
    }

    async function finish(win) {
      if (ended || !alive) return;
      ended = true;
      clock.stop();
      document.querySelectorAll('.feedback').forEach(x => x.remove());
      body.querySelectorAll('button').forEach(b => { b.disabled = true; });
      if (win) {
        ctx.sfx.play('win');
        ctx.sfx.vibrate(120);
        boss.classList.add('dead');
        body.replaceChildren(h('div', { class: 'qz-boss-msg win pop' }, '보스를 물리쳤어! 🎉'));
        await sleep(1600);
      } else {
        ctx.sfx.play('bad');
        body.replaceChildren(h('div', { class: 'qz-boss-msg lose' }, '시간 끝! 다음에 다시 도전하자 💪'));
        await sleep(1400);
      }
      if (!alive) return;
      done(rec.result({ bossWin: win }));
    }

    if (!n) { finish(false); } else show();
    return () => { alive = false; clock.stop(); ctx.stopSpeaking(); };
  },
};

// 애니메이션 클래스를 다시 시작
function restart(node, cls) {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
  node.addEventListener('animationend', () => node.classList.remove(cls), { once: true });
}
