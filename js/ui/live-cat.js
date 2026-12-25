// 돌아다니는 캐릭터: 혼자 산책하고 놀다가, 만지면 동작과 함께 영어로 한마디 한다
// 겹: walk(가로 이동) > btn(동작) > svg(보는 방향·숨쉬기). 화면 효과를 끄면 가만히 서 있고 말만 한다
import { h } from './dom.js';
import { burst, calm } from './fx.js';
import { sfx } from './sfx.js';
import { nextAct, tapAct, strollTo } from '../core/cat-acts.js';
import { petLine } from '../core/cat-talk.js';

const NOTE = '<svg viewBox="0 0 24 24"><path d="M9 18V5l10-2v13" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/><circle cx="6.500" cy="18" r="3.200" fill="currentColor"/><circle cx="16.500" cy="16" r="3.200" fill="currentColor"/></svg>';
const STAR = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="m12 2.800 2.800 6 6.500.8-4.800 4.500 1.200 6.500L12 17.400l-5.700 3.200 1.200-6.500L2.700 9.600l6.500-.8z"/></svg>';
const PROPS = {
  notes: [NOTE, NOTE, NOTE], stars: [STAR, STAR, STAR], zzz: ['Z', 'z', 'z'],
  yarn: ['<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ef6f8f"/><path d="M6 14 Q20 6 33 13 M4 22 Q19 13 36 21 M8 31 Q20 21 34 29 M13 6 Q8 20 16 36 M25 5 Q21 20 28 35" fill="none" stroke="#c9486a" stroke-width="2.200" stroke-linecap="round"/><path d="M11 12 q4 -4 9 -4" stroke="#fff" stroke-opacity=".7" stroke-width="2.400" fill="none" stroke-linecap="round"/></svg>'],
  butterfly: ['<svg viewBox="0 0 40 34"><g class="wing"><path d="M20 17 C6 -4 -2 8 6 18 C0 24 8 36 20 20z" fill="#8f7ff0"/><path d="M20 17 C34 -4 42 8 34 18 C40 24 32 36 20 20z" fill="#a99bff"/><circle cx="9" cy="11" r="2.600" fill="#fff" opacity=".8"/><circle cx="31" cy="11" r="2.600" fill="#fff" opacity=".8"/></g><path d="M20 10 V26 M20 11 l-4 -6 M20 11 l4 -6" stroke="#4a3628" stroke-width="2.200" stroke-linecap="round"/></svg>'],
  fish: ['<svg viewBox="0 0 44 26"><path d="M30 13 L43 3 V23z" fill="#3f8fc0"/><ellipse cx="18" cy="13" rx="16" ry="10" fill="#6fb8e0"/><path d="M4 16 Q18 26 32 15 Q18 20 4 16z" fill="#fff" opacity=".5"/><circle cx="10" cy="11" r="2.200" fill="#2a3a48"/></svg>'],
};

// hero: 움직이는 마당, say: 말풍선, room: [왼쪽, 오른쪽]으로 갈 수 있는 거리(px)를 주는 함수. 반환: { el, stop }
export function liveCat({ art, hero, say, sea = false, room = () => [0, 0], label = '내 캐릭터와 놀기' }) {
  const btn = h('button', { class: 'home-cat lc-cat', 'aria-label': label, onclick: tap }, art);
  const props = h('div', { class: 'lc-props', 'aria-hidden': 'true' });
  const walk = h('div', { class: 'lc-walk' }, h('i', { class: 'lc-shadow' }), btn, props);
  const el = h('div', { class: `lc-row${sea ? ' sea' : ''}` }, walk);
  let x = 0, face = 1, last = '', timer = 0, alive = true, said = '', visible = true;
  const wait = (ms, fn) => { clearTimeout(timer); timer = setTimeout(() => alive && fn(), ms); };

  function rest() { walk.className = 'lc-walk'; props.replaceChildren(); }
  function look(dir) { if (dir) face = dir; walk.style.setProperty('--face', face); props.style.setProperty('--face', face); }
  // 말풍선이 따라오되 마당 밖으로 나가지 않는다. 남은 만큼은 꼬리가 가리킨다
  function follow(ms) {
    if (!say) return;
    const spare = Math.max(0, (hero.clientWidth - say.offsetWidth) / 2), to = Math.max(-spare, Math.min(spare, x));
    const reach = Math.max(0, say.offsetWidth / 2 - 24);
    say.style.transition = ms ? `translate ${ms}ms linear` : '';
    say.style.translate = `${to}px 0`;
    say.style.setProperty('--tip', `${Math.max(-reach, Math.min(reach, x - to))}px`);
  }
  function move(to, speed) {
    const ms = Math.round(Math.abs(to - x) / speed * 1000);
    if (to !== x) look(to > x ? 1 : -1);
    x = to;
    walk.style.transition = `translate ${ms}ms ${speed > 80 ? 'ease-in-out' : 'linear'}`;
    walk.style.translate = `${x}px 0`;
    follow(ms);
    return ms;
  }
  function run(a) {
    rest();
    last = a.id;
    let ms = a.ms;
    if (a.go) {
      const to = strollTo(x, ...room());
      ms = Math.max(a.ms, move(to, a.id === 'walk' ? 34 : a.id === 'yarn' ? 62 : 90));
    }
    void walk.offsetWidth; // 같은 동작이 이어져도 처음부터 다시
    walk.classList.add(`act-${a.id}`);
    if (a.prop) props.replaceChildren(...PROPS[a.prop].map((p, i) => h('span', { class: `lc-prop ${a.prop} n${i}`, ...(p[0] === '<' ? { html: p } : {}) }, p[0] === '<' ? null : p)));
    wait(ms + 60, () => { rest(); idle(); });
  }
  function idle() {
    wait(900 + Math.random() * 2400, () => { if (visible && !calm() && document.visibilityState !== 'hidden') run(nextAct(last, new Date().getHours())); else idle(); });
  }
  function tap() {
    const a = tapAct(last), line = Math.random() < .3 ? petLine(said, new Date().getHours()) : a.line;
    said = line;
    if (say) { say.textContent = line; say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop'); }
    const r = btn.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height * .35, { shape: 'heart', count: 10, power: .7 });
    sfx.play('tap');
    sfx.vibrate(15);
    // 걷다가 만지면 그 자리에 선다
    x = Math.round(parseFloat(getComputedStyle(walk).translate) || 0);
    walk.style.transition = '';
    walk.style.translate = `${x}px 0`;
    follow(0);
    if (calm()) { last = a.id; return; }
    run(a);
  }
  const eye = new IntersectionObserver(([e]) => { visible = e.isIntersecting; walk.classList.toggle('lc-off', !visible); });
  eye.observe(el);
  look();
  idle();
  return { el, stop() { alive = false; clearTimeout(timer); eye.disconnect(); } };
}
