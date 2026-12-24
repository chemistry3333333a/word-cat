// 동사 문제 풀기 — 뜻, 3단 변화, 문장, 비슷한 동사, 보스가 함께 쓴다. 문제는 core/verb-map.js가 만든다
import { h, topBar, speakBtn, feedback, recorder, timer, sleep } from './kit.js';
import { isRight } from '../core/verb-map.js';
import { bossSvg } from '../ui/boss-art.js';

const BOSS_SECONDS = 120;
const restart = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

function promptOf(q, ctx) {
  if (q.type === 'meaning') {
    return { el: h('div', { class: 'qz-prompt' }, h('div', { class: 'q-sub' }, q.sub),
      h('div', { class: 'qz-row' }, h('div', { class: `q-word${q.speak ? '' : ' qz-ko'}` }, q.word), q.speak ? speakBtn(ctx, q.word) : null)) };
  }
  const blank = h('span', { class: 'qz-blank' }, q.type === 'forms' ? '?' : '____');
  if (q.type === 'forms') {
    let asked = false;
    const cells = q.forms.map(f => {
      if (f) return h('span', { class: 'vb-step' }, f);
      if (asked) return h('span', { class: 'vb-step off' }, '…');
      asked = true;
      return h('span', { class: 'vb-step ask' }, blank);
    });
    return { blank, el: h('div', { class: 'qz-prompt' }, h('div', { class: 'q-sub' }, q.sub), h('div', { class: 'vb-steps' }, cells), h('div', { class: 'qz-exko' }, q.ko)) };
  }
  return { blank, el: h('div', { class: 'qz-prompt' }, h('div', { class: 'vb-verb' }, q.sub), h('div', { class: 'qz-sentence' }, q.before, blank, q.after), h('div', { class: 'qz-exko' }, q.ko)) };
}

export default {
  mount(el, round, ctx, done) {
    const rec = recorder(round.gameId);
    const isBoss = round.gameId === 'VB';
    const total = round.questions.length;
    const queue = [...round.questions], tried = new Set();
    let solved = 0, at = 0, alive = true, ended = false;
    let boss, hpFill, hpText, clock;
    const bar = topBar(ctx, { right: isBoss ? `⏱ ${BOSS_SECONDS}` : `1/${total}` });
    const body = h('div', { class: 'qz-body' });
    el.append(bar.el);
    if (isBoss) {
      hpFill = h('i', { style: { width: '100%' } });
      hpText = h('span', { class: 'qz-hp-text' }, 'HP 100');
      boss = h('div', { class: 'qz-boss vb-boss', html: bossSvg(round.bossScene) });
      el.append(h('div', { class: 'qz-arena' }, h('div', { class: 'qz-hp' }, hpFill, hpText), boss));
      clock = timer(BOSS_SECONDS, left => bar.setRight(`⏱ ${Math.max(0, left)}`), () => bossEnd(false));
    } else if (round.gameId === 'VP') {
      el.append(h('div', { class: 'vb-feels' }, round.pair.verbs.map(v => h('div', {}, h('b', {}, v.en), v.feel))));
    }
    el.append(body);

    function show() {
      if (!alive || ended) return;
      const q = queue.shift();
      if (!q) {
        if (isBoss) bossEnd(true);
        else { bar.setProgress(1); done(rec.result()); }
        return;
      }
      if (!isBoss) { at += 1; bar.setProgress((at - 1) / total); bar.setRight(`${at}/${total}`); }
      const { el: prompt, blank } = promptOf(q, ctx);
      let locked = false;
      const buttons = q.options.map(text => h('button', { class: 'btn', onclick: () => pick(text) }, text));
      body.replaceChildren(prompt, h('div', { class: 'choices vb-two' }, buttons));
      if (q.speak) ctx.say(q.word);

      async function pick(text) {
        if (locked || !alive || ended) return;
        locked = true;
        const ok = isRight(q, text);
        buttons.forEach(b => {
          if (b.textContent === q.answer) b.classList.add('is-ok');
          else if (b.textContent === text) b.classList.add('is-bad');
        });
        if (blank) { blank.textContent = q.answer; blank.classList.add(ok ? 'ok' : 'bad'); }
        if (!tried.has(q)) { tried.add(q); rec.answer(q.key, ok); }
        ctx.say(q.say);
        if (isBoss) {
          if (ok) { solved += 1; hit(); } else { restart(el, 'shake'); queue.push(q); }
          bar.setProgress(solved / total);
        }
        const long = q.type === 'sentence' || q.type === 'pair';
        await feedback(ctx, ok, q.note, { wait: long && !isBoss, ms: !ok ? (long ? 4500 : 2800) : isBoss ? 800 : long ? 1500 : 1000 });
        show();
      }
    }

    function hit() {
      const hp = Math.round(100 * (1 - solved / total));
      hpFill.style.width = `${hp}%`;
      hpFill.classList.toggle('low', hp <= 30);
      hpText.textContent = `HP ${hp}`;
      restart(boss, 'hit');
    }

    async function bossEnd(win) {
      if (ended || !alive) return;
      ended = true;
      clock.stop();
      document.querySelectorAll('.feedback').forEach(x => x.remove());
      ctx.sfx.play(win ? 'win' : 'bad');
      if (win) boss.classList.add('dead');
      body.replaceChildren(h('div', { class: `qz-boss-msg ${win ? 'win pop' : 'lose'}` }, win ? '보스를 물리쳤어! 🎉' : '시간 끝! 다음에 다시 도전하자 💪'));
      await sleep(1500);
      if (alive) done(rec.result({ bossWin: win }));
    }

    show();
    return () => { alive = false; clock?.stop(); ctx.stopSpeaking(); };
  },
};
