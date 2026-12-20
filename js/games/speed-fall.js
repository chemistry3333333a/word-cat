// G 떨어지는 단어: 낙하산을 탄 말 여러 개가 바닥에 닿기 전에 짝이 되는 버튼을 누른다.
// 세 판(뜻 → 영어 → 세 개씩)과 특별 단어(황금·얼음·폭탄·하트). 하트 3개. 규칙은 fall-core.js
import { topBar, recorder, h } from './kit.js';
import { burst } from '../ui/fx.js';
import { WAVES, FEVER, planBlocks, clash, fillSlots, faceOf, points, gapFor } from './fall-core.js';

const HEARTS = 3;
const ICE_SECONDS = 4, ICE_SPEED = .25;
const SLIP = .12;       // 틀린 버튼을 누르면 맨 아래 단어가 이만큼 미끄러진다
const GRACE = .35;      // 버튼이 막 바뀐 순간의 잘못 누름은 봐준다
const KINDS = {
  gold: { icon: '⭐', pop: '황금 단어!' },
  ice: { icon: '❄️', pop: '얼음! 천천히~' },
  bomb: { icon: '💣', pop: '펑! 모두 터졌다!' },
  heart: { icon: '💖', pop: '하트 +1' },
};
const SHAPE = { gold: 'star', ice: 'bubble', heart: 'heart' };
const CHUTE = ['#f2785c', '#4fa5c0', '#f2b32e', '#8f8ae6', '#4fc08a'];
const chute = c => `<svg viewBox="0 0 60 40" aria-hidden="true"><path d="M5,21 L26,39 M55,21 L34,39 M30,20 V39" stroke="#fff" stroke-width="1.800"/><path d="M3,22 Q5,1 30,1 Q55,1 57,22 Q50,16 43.500,22 Q37,16 30,22 Q23,16 16.500,22 Q10,16 3,22z" fill="${c}"/><path d="M16.500,22 Q18,5 30,1 Q42,5 43.500,22 Q37,16 30,22 Q23,16 16.500,22z" fill="#fff" opacity=".45"/></svg>`;

export default {
  id: 'G',
  mount(el, round, ctx, done) {
    const rec = recorder('G');
    const rng = ctx.rng || Math.random;
    const plan = planBlocks(round.words, rng);
    const judged = new Set();
    const timeouts = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timeouts.delete(id); fn(); }, ms); timeouts.add(id); };
    let live = [], slots = [null, null, null, null];
    let next = 0, wave = -1, hearts = HEARTS, score = 0, combo = 0, lane = 1;
    let sinceSpawn = 99, sinceFill = 99, hold = 0, ice = 0, last = null, raf = 0, over = false, disposed = false;

    const heartText = () => '❤️'.repeat(hearts) + '🤍'.repeat(HEARTS - hearts);
    const bar = topBar(ctx, { right: heartText() });
    const scoreEl = h('div', { class: 'ox-score' }, '⭐ 0점');
    const comboEl = h('div', { class: 'combo' });
    const banner = h('div', { class: 'fall-banner', role: 'status' });
    const area = h('div', { class: 'fall-area' }, banner);
    const buttons = slots.map((_, i) => h('button', { class: 'btn', onclick: () => tap(i) }));
    el.append(h('div', { class: 'game speed-fall' },
      bar.el, h('div', { class: 'row fall-info' }, scoreEl, comboEl), area, h('div', { class: 'grid2 fall-choices' }, buttons)));

    const face = () => WAVES[wave].face;
    const record = (key, ok) => { if (!judged.has(key)) { judged.add(key); rec.answer(key, ok); } };
    const floorOf = b => Math.max(40, area.clientHeight - b.el.offsetHeight - 2);
    const place = b => {
      const w = b.el.offsetWidth, x = Math.max(6, Math.min(area.clientWidth - w - 6, area.clientWidth * (b.lane + .5) / 3 - w / 2));
      b.el.style.transform = `translate(${x}px, ${b.y * floorOf(b)}px)`;
    };
    const boom = (b, shape, power = 1) => {
      const r = b.el.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, { ...(shape ? { shape } : {}), power });
    };
    const pop = (b, text) => {
      const p = h('div', { class: 'fall-pop' }, text);
      const r = b.el.getBoundingClientRect(), a = area.getBoundingClientRect();
      area.append(p);
      const half = p.offsetWidth / 2 + 6;
      p.style.left = `${Math.max(half, Math.min(a.width - half, r.left - a.left + r.width / 2))}px`;
      p.style.top = `${Math.max(16, r.top - a.top)}px`;
      later(() => p.remove(), 900);
    };
    const say = (title, text) => banner.replaceChildren(h('b', {}, title), h('span', {}, text));

    function paintButtons() {
      buttons.forEach((b, i) => {
        b.className = 'btn';
        b.disabled = false;
        b.textContent = slots[i]?.label || '';
        b.style.visibility = slots[i] ? '' : 'hidden';
      });
      sinceFill = 0;
    }

    function showCombo() {
      const hot = combo >= FEVER;
      area.classList.toggle('fever', hot);
      comboEl.textContent = hot ? `🔥 ${combo}콤보 · 점수 2배!` : combo >= 2 ? `🔥 ${combo}콤보!` : '';
    }

    function spawn() {
      const { word, kind } = plan[next];
      do lane = Math.floor(rng() * 3); while (live.some(b => b.lane === lane));
      const b = { word, kind, lane, y: 0 };
      b.el = h('div', { class: `fall-block ${kind}` },
        h('span', { class: 'fall-chute', html: chute(CHUTE[next % CHUTE.length]) }),
        h('span', { class: 'fall-word' }, KINDS[kind] ? h('i', {}, KINDS[kind].icon) : null, faceOf(word, face())));
      next += 1;
      area.append(b.el);
      live.push(b);
      place(b);
      slots = fillSlots(slots, live.map(x => x.word), round.pool, face(), rng);
      paintButtons();
      bar.setProgress((next - 1) / plan.length);
      sinceSpawn = 0;
      if (face() === 'en') ctx.say(word.en); // 영어가 나오면 읽어 준다
    }

    function remove(b, cls) {
      live = live.filter(x => x !== b);
      b.el.classList.add(cls);
      later(() => b.el.remove(), 260);
    }

    function tap(i) {
      if (over || hold > 0 || !slots[i]) return;
      const b = live.find(x => x.word.key === slots[i].key);
      if (!b) return wrong(i);
      combo += 1;
      let got = points(combo, b.kind);
      record(b.word.key, true);
      if (b.kind === 'ice') ice = ICE_SECONDS;
      if (b.kind === 'heart' && hearts < HEARTS) { hearts += 1; bar.setRight(heartText()); }
      if (b.kind === 'bomb') for (const x of live.filter(x => x !== b)) {
        got += 10;
        boom(x, 'star');
        remove(x, 'gone');
        const at = slots.findIndex(s => s?.key === x.word.key);
        if (at >= 0) { slots[at] = null; buttons[at].disabled = true; }
      }
      score += got;
      boom(b, SHAPE[b.kind], b.kind === 'bomb' ? 1.7 : 1);
      pop(b, KINDS[b.kind] ? `${KINDS[b.kind].pop} +${got}` : `+${got}`);
      remove(b, 'gone');
      slots[i] = null;
      buttons[i].classList.add('is-ok');
      buttons[i].disabled = true;
      if (face() === 'ko' || !live.length) ctx.say(b.word.en);
      ctx.sfx.play('ok');
      scoreEl.textContent = `⭐ ${score}점`;
      showCombo();
    }

    function wrong(i) {
      if (sinceFill < GRACE || !live.length) return;
      const low = live.reduce((a, b) => (b.y > a.y ? b : a));
      combo = 0;
      showCombo();
      record(low.word.key, false);
      buttons[i].classList.add('is-bad');
      buttons[i].disabled = true;
      slots[i] = null;
      low.y = Math.min(.98, low.y + SLIP);
      low.el.classList.remove('slip');
      void low.el.offsetWidth;
      low.el.classList.add('slip');
      ctx.sfx.play('bad');
      ctx.sfx.vibrate(60);
    }

    // 바닥에 닿음: 잠깐 멈추고 짝을 보여 준다
    function land(b) {
      hearts -= 1;
      combo = 0;
      showCombo();
      bar.setRight(heartText());
      record(b.word.key, false);
      b.el.className = 'fall-block miss';
      b.el.replaceChildren(h('span', { class: 'fall-word' }, `${faceOf(b.word, 'ko')} = ${b.word.en}`));
      b.y = 1;
      place(b);
      const at = slots.findIndex(s => s?.key === b.word.key);
      if (at >= 0) { buttons[at].classList.add('is-ok'); buttons[at].disabled = true; slots[at] = null; }
      ctx.sfx.play('bad');
      ctx.sfx.vibrate(80);
      ctx.say(b.word.en);
      hold = 1.3;
      live = live.filter(x => x !== b);
      later(() => b.el.remove(), 1300);
    }

    function startWave(n) {
      wave = n;
      const w = WAVES[n];
      say(w.title, w.text);
      banner.classList.add('show');
      slots = [null, null, null, null];
      paintButtons();
      hold = 1.7;
      ice = 0;
      area.classList.remove('icy');
      sinceSpawn = 99;
    }

    function finish() {
      over = true;
      cancelAnimationFrame(raf);
      bar.setProgress(1);
      live.forEach(b => b.el.remove());
      buttons.forEach(b => { b.style.visibility = 'hidden'; });
      area.classList.remove('fever', 'icy');
      say(hearts > 0 ? '끝까지 해냈어! 🎉' : '하트가 다 떨어졌어!', `⭐ ${score}점`);
      banner.classList.add('show');
      ctx.sfx.play(hearts > 0 ? 'win' : 'bad');
      later(() => { if (!disposed) done(rec.result({ score })); }, 1300);
    }

    function step(dt) {
      if (hold > 0) {
        hold -= dt;
        if (hold <= 0) banner.classList.remove('show');
        return;
      }
      if (hearts <= 0) return finish();
      sinceSpawn += dt;
      sinceFill += dt;
      ice = Math.max(0, ice - dt);
      area.classList.toggle('icy', ice > 0);
      const w = WAVES[wave], speed = (ice > 0 ? ICE_SPEED : 1) / w.secs;
      for (const b of live) { b.y += speed * dt; place(b); }
      const down = live.find(b => b.y >= 1);
      if (down) return land(down);
      const up = plan[next];
      if (!up && !live.length) { if (sinceSpawn > .5) finish(); return; }
      if (up && up.wave !== wave) { if (!live.length) startWave(up.wave); return; }
      const ready = live.length ? live.length < w.live && sinceSpawn >= gapFor(w, combo) && ice <= 0 : sinceSpawn >= .5;
      if (up && ready && !live.some(b => clash(b.word, up.word))) spawn();
    }

    function loop(t) {
      raf = requestAnimationFrame(loop);
      // 그만할까? 창이 떠 있으면 멈춘다
      const dt = last === null || document.querySelector('.modal-back') ? 0 : Math.min(.05, (t - last) / 1000);
      last = t;
      if (dt) step(dt);
    }

    if (plan.length) { startWave(0); raf = requestAnimationFrame(loop); }
    else finish();

    return () => {
      disposed = true;
      over = true;
      cancelAnimationFrame(raf);
      timeouts.forEach(clearTimeout);
      timeouts.clear();
    };
  },
};
