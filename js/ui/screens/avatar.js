// 내 캐릭터 — 꾸미기 + 아이템 상점
import { app } from '../../app.js';
import { h, toast } from '../dom.js';
import { go } from '../router.js';
import { drawAvatar } from '../avatar-svg.js';
import { liveCat } from '../live-cat.js';
import { sfx } from '../sfx.js';
import { burst, calm, clear as clearFx } from '../fx.js';
import { groupTabs } from './onboarding.js';
import { currentScene, scenePage } from '../scene.js';
import { iconSvg } from '../map-art.js';
import { SLOTS, SLOT_NAMES, ensureAvatar, itemsFor, canBuy, buy, equip, isOwned, availableStars, currentLevel, itemById, rarityOf, RARITY, randomOutfit, FRIENDS, friendOf, setFriend } from '../../core/avatar.js';

let lastSlot = 'hat'; // 화면을 다시 열어도 마지막 탭 유지

export function avatarScreen(el) {
  const { state } = app;
  let live = null; // 지금 서 있는 캐릭터
  let trying = null; // trying: 사기 전에 입어 보는 아이템

  const { scene } = currentScene();
  const root = scenePage(scene, 1000); // 옷을 바꿔도 스크롤이 튀지 않게 안쪽만 다시 그린다
  const bar = h('div', { class: 'home-bar gl-bar' }), hero = h('div', { class: 'home-hero hl-hero av-hero' });
  const panel = h('div', { class: 'home-panel' });
  // 친구 고르기: 접으면 고른 친구와 셋만, 펼치면 모두 (옆으로 미는 목록은 마우스로 밀 수 없다)
  const picks = FRIENDS.map(f => h('button', { class: 'av-friend', onclick: () => switchFriend(f.id) }, h('span', { class: 'av-look' }, drawAvatar(f.id, {}, 58)), h('b', {}, f.name)));
  const strip = h('div', { class: 'av-friends', role: 'group', 'aria-label': '친구 고르기' }, picks);
  let group = friendOf(state).character, open = false;
  const more = h('button', { class: 'home-plain av-more', onclick: () => { open = !open; sfx.play('tap'); showGroup(group); } });
  function showGroup(ch) {
    group = ch;
    const mine = FRIENDS.filter(f => f.character === ch), me = friendOf(state);
    const seen = open ? mine : [...mine.filter(f => f === me), ...mine.filter(f => f !== me)].slice(0, 4);
    FRIENDS.forEach((f, i) => { picks[i].hidden = !seen.includes(f); });
    more.textContent = open ? '접기 ▴' : `${mine.length}${ch === 'cat' ? '마리' : '명'} 모두 보기 ▾`;
    more.setAttribute('aria-expanded', String(open));
  }
  const friends = h('div', { class: 'home-panel av-pick' }, groupTabs(group, showGroup), strip, more);
  root.firstChild.append(bar, hero, friends, panel);
  el.append(root);

  function render() {
    const ch = state.profile.character === 'blocky' ? 'blocky' : 'cat';
    if (!state.profile.character) state.profile.character = ch;
    const me = friendOf(state), equipped = ensureAvatar(state).equipped[ch];
    const level = currentLevel(state);
    const stars = availableStars(state);

    const tiles = itemsFor(ch).filter(i => i.slot === lastSlot).map(item => {
      const owned = isOwned(state, item.id);
      const on = equipped[item.slot] === item.id;
      const locked = !owned && (item.king || level < item.unlockLevel);
      const poor = !owned && !locked && stars < item.price;
      const status = on ? '입고 있어' : owned ? '갖고 있어' : item.king ? `${item.king * 10}단계 왕 보스` : locked ? `Lv.${item.unlockLevel}에 열려` : [h('span', { class: 'home-star', html: iconSvg('star') }), item.price];
      const cls = ['av-item', on && 'on', trying === item.id && 'trying', owned && 'owned', locked && 'locked', poor && 'poor'].filter(Boolean).join(' ');
      return h('button', { class: cls, 'aria-pressed': on ? 'true' : 'false', onclick: () => tap(item) },
        h('span', { class: 'av-look' }, drawAvatar(me.id, { [item.slot]: item.id }, 76)),
        h('span', { class: `av-rare ${rarityOf(item)}` }, RARITY[rarityOf(item)]),
        h('b', {}, item.name),
        h('small', {}, status));
    });

    bar.replaceChildren(
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'gl-title grow' }, h('h2', {}, '내 캐릭터')),
      h('span', { class: 'home-stat' }, h('span', { class: 'home-star', html: iconSvg('star') }), stars),
      h('span', { class: 'home-stat' }, `Lv.${level}`));
    const wish = trying && itemById(trying);
    live?.stop();
    const say = h('div', { class: 'home-say', 'aria-live': 'polite' }, wish ? '어때, 잘 어울려?' : `${state.profile.name || ''} ${me.name}`.trim());
    live = liveCat({ art: drawAvatar(me.id, wish ? { ...equipped, [wish.slot]: wish.id } : equipped, 168), hero, say, sea: scene === 1, room: () => { const side = Math.max(0, (hero.clientWidth - 168) / 2); return [-side, side]; } });
    hero.replaceChildren(say, live.el);
    panel.replaceChildren(...[
      h('div', { class: 'av-tabs', role: 'tablist' }, SLOTS.map(slot =>
        h('button', {
          class: slot === lastSlot ? 'on' : '', role: 'tab', 'aria-selected': slot === lastSlot ? 'true' : 'false',
          onclick: () => { lastSlot = slot; trying = null; sfx.play('tap'); render(); },
        }, SLOT_NAMES[slot]))),
      h('div', { class: 'av-grid' }, tiles),
      wish ? tryBar(wish) : [
        h('p', { class: 'av-help' }, '누르면 입어 볼 수 있어. 입은 걸 다시 누르면 벗어.'),
        ensureAvatar(state).owned[ch].length > 2 ? h('button', { class: 'home-plain av-dice', onclick: shuffleLook }, '🎲 아무거나 입어 보기') : null].filter(Boolean)].flat());
    FRIENDS.forEach((f, i) => { picks[i].classList.toggle('on', f === me); picks[i].setAttribute('aria-pressed', String(f === me)); });
  }

  // 입어 보는 중: 살 수 있으면 사기, 아니면 얼마나 더 모아야 하는지
  function tryBar(item) {
    const c = canBuy(state, item.id);
    return h('div', { class: 'av-try' },
      h('div', { role: 'status' }, h('b', {}, item.name), h('small', {}, c.ok ? `별 ${item.price}개` : c.reason)),
      h('button', { class: 'av-off', onclick: () => { trying = null; render(); } }, '벗기'),
      c.ok ? h('button', { onclick: () => purchase(item) }, '사기') : null);
  }

  function shuffleLook() {
    randomOutfit(state);
    app.save();
    sfx.play('tap');
    render();
    celebrate(false);
  }

  // 새 옷을 입으면 폴짝 뛰고, 샀을 때는 별이 터진다
  function celebrate(bought) {
    const art = hero.querySelector('.avatar-svg');
    if (!calm()) art.animate([{ transform: 'none' }, { transform: 'translateY(-24px) rotate(-5deg)' }, { transform: 'scale(1.06, .93)' }, { transform: 'none' }], { duration: 500, iterations: bought ? 2 : 1, easing: 'ease-out' });
    if (!bought) return;
    const b = art.getBoundingClientRect();
    burst(b.left + b.width / 2, b.top + b.height / 2, { shape: 'star', count: 34, power: 1.5 });
  }

  function tap(item) {
    const ch = state.profile.character;
    if (isOwned(state, item.id)) {
      trying = null;
      const on = state.avatar.equipped[ch][item.slot] === item.id;
      equip(state, on ? null : item.id, item.slot);
      app.save();
      sfx.play('tap');
      render();
      if (!on) celebrate(false);
      return;
    }
    trying = trying === item.id ? null : item.id;
    sfx.play('tap');
    render();
    if (trying) root.scrollIntoView?.({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  }

  function purchase(item) {
    if (!canBuy(state, item.id).ok) return;
    buy(state, item.id);
    equip(state, item.id, item.slot);
    trying = null;
    app.save();
    sfx.play('win');
    toast(`${item.name} 득템! 바로 입었어 ✨`);
    render();
    celebrate(true);
  }

  // 고양이끼리, 블록 친구끼리는 옷을 함께 입는다. 언제든 되돌릴 수 있어 묻지 않고 바꾼다
  function switchFriend(id) {
    if (id === friendOf(state).id) return;
    setFriend(state, id);
    trying = null;
    app.save();
    sfx.play('tap');
    render();
    celebrate(false);
    root.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); // 바뀐 모습이 보이게
  }

  render();
  showGroup(group);
  return () => { live?.stop(); clearFx(); };
}
