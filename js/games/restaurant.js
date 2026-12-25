// RS 고양이 식당 — 손님의 영어 주문을 읽고 선반의 음식을 눌러 쟁반에 담는다. 재촉하는 시간은 없다
// RL 듣기 식당 — 같은 놀이를 글자 없이 귀로 푼다. 글자를 보면 힌트
// 뜻을 보고 맞히면 힌트(0.5점). 틀리면 주문과 쟁반을 나란히 보여 주고 '다음'을 눌러야 넘어간다
import { h, topBar, speakBtn, feedback, recorder } from './kit.js';
import { partsOf, nameKo, phraseEn, countTray, trayDiff, mixUp, TRAY_MAX } from '../core/restaurant.js';

// 음식 그림: 크기는 실제 크기와 S·L 표시로, 재료는 작은 그림(뺀 것은 줄을 긋는다)으로
function art(id) {
  const p = partsOf(id);
  return h('span', { class: `rs-art ${p.form ? `f-${p.form}` : ''}`, 'aria-hidden': 'true' }, h('span', {}, p.emoji),
    p.form === 's' || p.form === 'l' ? h('i', { class: 'rs-size' }, p.form.toUpperCase()) : p.form ? h('i', { class: 'rs-add' }, p.add[2]) : null);
}

export const makeRestaurant = (id, { listen = false } = {}) => ({
  id,
  mount(el, round, ctx, done) {
    const rec = recorder(id);
    const orders = round.words, n = orders.length;
    let i = 0, alive = true;
    const bar = topBar(ctx, { right: `1/${n}` });
    const body = h('div', { class: 'qz-body rs-body' });
    el.append(bar.el, body);

    function show() {
      if (!alive) return;
      if (i >= n) { bar.setProgress(1); done(rec.result()); return; }
      bar.setProgress(i / n);
      bar.setRight(`${i + 1}/${n}`);
      const o = orders[i], tray = [];
      let peeked = false, locked = false;

      const en = h('b', { class: 'rs-en', hidden: listen }, o.say.map(s => h('span', {}, s.en)));
      const ko = h('small', { class: 'rs-ko', hidden: true }, o.ko[0]);
      const wave = listen ? h('span', { class: 'rs-wave' }, '👂 주문을 잘 들어 봐') : null;
      const mean = h('button', { class: 'btn btn-small', onclick: () => { peeked = true; if (en.hidden) en.hidden = false; else ko.hidden = false; label(); } });
      const label = () => {
        mean.textContent = en.hidden ? '글자 보기' : '뜻 보기';
        mean.hidden = !ko.hidden;
        if (wave) wave.hidden = !en.hidden;
      };
      label();
      const sound = ctx.hasVoice ? [speakBtn(ctx, o.en, { rate: .85 }), h('button', { class: 'speak-btn', 'aria-label': '천천히 듣기', onclick: () => ctx.speak(o.en, { rate: .55 }) }, '🐢')] : [];
      const tools = h('div', { class: 'rs-tools' }, ...sound, mean);
      const face = h('span', { class: 'rs-face', 'aria-hidden': 'true' }, o.face);
      const trayEl = h('div', { class: 'rs-tray', role: 'group', 'aria-label': '쟁반' });
      const shelf = h('div', { class: 'rs-shelf' }, o.shelf.map(d =>
        h('button', { class: 'rs-dish', 'aria-label': `${nameKo(d)} 담기`, onclick: () => add(d) }, art(d), h('small', {}, nameKo(d)))));
      const act = h('button', { class: 'btn btn-primary rs-act', onclick: serve }, '손님에게 주기');
      const work = h('div', { class: 'rs-work' }, shelf, act);
      body.replaceChildren(
        h('div', { class: 'rs-order' }, face, h('div', { class: 'rs-say' }, h('small', { class: 'rs-rank' }, round.rank || '고양이 식당'), wave, en, ko, tools)),
        trayEl, work);
      draw();
      if (listen) ctx.speak(o.en, { rate: .85 }); else ctx.say(o.en);

      function draw() {
        const got = Object.entries(countTray(tray));
        trayEl.replaceChildren(...(got.length
          ? got.map(([d, k]) => h('button', { class: 'rs-chip', 'aria-label': `${nameKo(d)} ${k}개, 하나 빼기`, onclick: () => take(d) }, art(d), h('b', {}, `×${k}`)))
          : [h('span', { class: 'rs-empty' }, '음식을 눌러 담아 봐. 쟁반에서 누르면 빠져')]));
        act.disabled = !got.length;
      }
      function add(d) {
        if (locked || tray.length >= TRAY_MAX) return;
        tray.push(d);
        ctx.sfx.play('tap');
        draw();
      }
      function take(d) {
        if (locked) return;
        tray.splice(tray.lastIndexOf(d), 1);
        ctx.sfx.play('tap');
        draw();
      }

      async function serve() {
        if (locked || !alive || !tray.length) return;
        locked = true;
        ctx.stopSpeaking();
        const ok = !trayDiff(o.want, tray).length;
        rec.answer(o.key, ok, ok && peeked ? { hint: true } : {});
        en.hidden = false; ko.hidden = false; label();
        trayEl.querySelectorAll('button').forEach(b => { b.disabled = true; });
        if (ok) {
          face.classList.add('happy');
          act.disabled = true;
          shelf.querySelectorAll('button').forEach(b => { b.disabled = true; });
          ctx.say('Thank you! It looks delicious!');
        } else {
          trayEl.remove();
          const both = compare();
          work.replaceChildren(both);
          ctx.say(o.en);
          requestAnimationFrame(() => both.scrollIntoView({ block: 'end' })); // 아래 정답 띠에 가리지 않게(css의 여백만큼 올라온다)
        }
        await feedback(ctx, ok, '', { ms: 1500, wait: true, cat: ok ? '' : mixUp(o, tray) });
        if (!alive) return;
        i += 1;
        show();
      }

      // 왼쪽은 손님의 주문, 오른쪽은 내가 담은 것. 다른 줄은 붉게
      function compare() {
        const got = countTray(tray), wrong = new Set(trayDiff(o.want, tray).map(d => d.id));
        const side = (title, list, words) => h('div', { class: 'rs-side' }, h('b', {}, title),
          Object.entries(list).map(([d, k]) => h('div', { class: `rs-line${wrong.has(d) ? ' miss' : ''}` }, art(d), h('span', {}, h('b', {}, `×${k}`), h('small', {}, words ? phraseEn(d, k) : nameKo(d))))));
        return h('div', { class: 'rs-compare' }, side('손님의 주문', o.want, true), side('내 쟁반', got, false));
      }
    }

    show();
    return () => { alive = false; ctx.stopSpeaking(); };
  },
});
