// 칭찬 연출: 게임 중 정답·연속 정답, 크게 축하하는 화면
import { h } from './dom.js';
import { drawAvatar } from './avatar-svg.js';
import { burst, party, partyFor, calm } from './fx.js';
import { friendOf } from '../core/avatar.js';
import { createStreak } from '../core/cheer.js';
import { ICONS, chestSvg } from './map-art.js';

// 게임에 넘길 sfx. 효과음 이름에 맞춰 화면 효과도 함께 낸다 → 게임 코드는 그대로 둔다
export function cheeringSfx(sfx, holder, { fast, avatar }) {
  const streak = createStreak(fast);
  let tap = null, lastHit = -1, feverHits = 0;
  const badge = h('div', { class: 'fever-badge', role: 'status' }, '🔥 피버! 점수 2배');
  holder.addEventListener('pointerup', e => { tap = { x: e.clientX, y: e.clientY, at: performance.now() }; }, true);
  const spot = () => (tap && performance.now() - tap.at < 1200 ? [tap.x, tap.y] : [innerWidth / 2, innerHeight * .42]);

  function hit() {
    const now = performance.now();
    if (now - lastHit < 60) return false; // 마지막 정답과 마무리 칭찬이 한꺼번에 오는 게임이 있다
    lastHit = now;
    const r = streak.hit();
    const [x, y] = spot();
    burst(x, y, r.milestone ? { count: 34, power: 1.5 } : {});
    holder.querySelector('.play-cat svg')?.animate([{ transform: 'none' }, { transform: 'translateY(-26px) scale(.97, 1.05)' }, { transform: 'scale(1.06, .92)' }, { transform: 'none' }], { duration: calm() ? 0 : 480, easing: 'ease-out' });
    holder.classList.toggle('hot', r.fever);
    if (r.fever) { feverHits += 1; if (!badge.isConnected) holder.append(badge); }
    // 피버가 시작되면 냥이가 알려 준다(빠른 게임은 배지만)
    if (r.feverStart && !fast) praise(holder, r.streak, avatar(), '피버 타임이다냥! 🔥');
    else if (r.milestone) praise(holder, r.streak, avatar());
    return r.milestone;
  }
  return {
    ...sfx,
    play(name) {
      if (!holder.isConnected) return;
      if (name === 'ok' || name === 'combo') { if (hit()) name = 'combo'; }
      else if (name === 'bad') { streak.miss(); holder.classList.remove('hot'); badge.remove(); }
      else if (name === 'win') party('cannons');
      sfx.play(name);
    },
    feverHits: () => feverHits,
  };
}

function praise(holder, n, art, extra = '') {
  holder.querySelector('.streak-pop')?.remove();
  const el = h('div', { class: 'streak-pop', role: 'status' }, art, h('b', {}, `${n}번 연속 정답!`, extra ? h('small', {}, extra) : null));
  el.addEventListener('animationend', e => { if (e.target === el) el.remove(); });
  holder.append(el);
}

// 금메달 그림. icon 대신 text를 주면 글자를 새긴다
export function medalArt({ icon, text }) {
  const face = text ? `<text x="60" y="72" text-anchor="middle" font-size="34" font-weight="900" fill="#fff">${Number(text)}</text>` : `<g transform="translate(33,33) scale(2.25)" fill="#fff">${ICONS[icon]}</g>`;
  return h('div', { class: 'party-art', html: `<svg viewBox="0 0 120 120"><defs><linearGradient id="pa-gold" x2="1" y2="1"><stop stop-color="#ffe08a"/><stop offset=".5" stop-color="#f2b32e"/><stop offset="1" stop-color="#d98f14"/></linearGradient></defs><circle cx="60" cy="66" r="50" fill="#b97a10"/><circle cx="60" cy="60" r="50" fill="url(#pa-gold)"/><circle cx="60" cy="60" r="42" fill="none" stroke="#fff3c9" stroke-width="3"/>${face}</svg>` });
}
export const chestArtBig = () => h('div', { class: 'party-art', html: chestSvg('done') });

// 화면 가득 축하. 누르면 닫힌다
export function partyOverlay({ art, title, text, onClose }) {
  const ov = h('div', { class: 'overlay-full party', onclick: () => { ov.remove(); onClose?.(); } },
    h('div', { class: 'party-rays', 'aria-hidden': 'true' }), art, h('h2', {}, title), h('p', {}, text),
    h('button', { class: 'map-go party-ok' }, '좋아!'));
  document.body.append(ov);
  partyFor(3);
  return ov;
}

export const avatarOf = (state, size) => drawAvatar(friendOf(state).id, state.avatar.equipped[state.profile.character], size);

// 지도의 보물상자를 열었을 때
// 상자마다 나오는 게 달라서 열 때마다 다른 화면
const emojiArt = icon => h('div', { class: 'party-art party-emoji' }, icon);
export const chestOverlay = (r, onClose) => partyOverlay({
  onClose,
  ...(r.item ? { art: emojiArt(r.item.icon), title: `${r.item.name} 아이템을 얻었어!`, text: '내 캐릭터에서 입어 볼 수 있어' }
    : r.jackpot ? { art: emojiArt('🌟'), title: `대박! 별 ${r.stars}개!`, text: '스무 상자에 하나 나오는 황금 상자야' }
    : r.boost ? { art: emojiArt('🎟️'), title: 'XP 2배 티켓!', text: `다음 ${r.boost}판은 XP를 두 배로 받아` }
    : { art: chestArtBig(), title: `별 ${r.stars}개를 얻었어!`, text: '별을 모아 꾸미기 아이템을 사 봐' }),
});
