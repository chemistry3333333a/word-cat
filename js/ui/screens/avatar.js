// 내 캐릭터 — 꾸미기 + 아이템 상점
import { app } from '../../app.js';
import { h, toast, confirmDialog } from '../dom.js';
import { go } from '../router.js';
import { drawAvatar } from '../avatar-svg.js';
import { sfx } from '../sfx.js';
import { burst, calm, clear as clearFx } from '../fx.js';
import { currentScene, scenePage } from '../scene.js';
import { iconSvg } from '../map-art.js';
import { SLOTS, SLOT_NAMES, ensureAvatar, itemsFor, canBuy, buy, equip, isOwned, availableStars, currentLevel } from '../../core/avatar.js';

const CHAR_NAMES = { cat: '고양이', blocky: '블록 친구' };
let lastSlot = 'hat'; // 화면을 다시 열어도 마지막 탭 유지

export function avatarScreen(el) {
  const { state } = app;
  let busy = false;

  const { scene } = currentScene();
  const root = scenePage(scene, 1000); // 옷을 바꿔도 스크롤이 튀지 않게 안쪽만 다시 그린다
  const bar = h('div', { class: 'home-bar gl-bar' }), hero = h('div', { class: 'home-hero av-hero' });
  const panel = h('div', { class: 'home-panel' }), swap = h('button', { class: 'home-plain', onclick: switchCharacter });
  root.firstChild.append(bar, hero, panel, swap);
  el.append(root);

  function render() {
    const ch = state.profile.character === 'blocky' ? 'blocky' : 'cat';
    if (!state.profile.character) state.profile.character = ch;
    const equipped = ensureAvatar(state).equipped[ch];
    const level = currentLevel(state);
    const stars = availableStars(state);

    const tiles = itemsFor(ch).filter(i => i.slot === lastSlot).map(item => {
      const owned = isOwned(state, item.id);
      const on = equipped[item.slot] === item.id;
      const locked = !owned && level < item.unlockLevel;
      const poor = !owned && !locked && stars < item.price;
      const status = on ? '입고 있어' : owned ? '갖고 있어' : locked ? `Lv.${item.unlockLevel}에 열려` : [h('span', { class: 'home-star', html: iconSvg('star') }), item.price];
      const cls = ['av-item', on && 'on', owned && 'owned', locked && 'locked', poor && 'poor'].filter(Boolean).join(' ');
      return h('button', { class: cls, 'aria-pressed': on ? 'true' : 'false', onclick: () => tap(item) },
        h('span', { class: 'av-look' }, drawAvatar(ch, { [item.slot]: item.id }, 76)),
        h('b', {}, item.name),
        h('small', {}, status));
    });

    bar.replaceChildren(
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'gl-title grow' }, h('h2', {}, '내 캐릭터')),
      h('span', { class: 'home-stat' }, h('span', { class: 'home-star', html: iconSvg('star') }), stars),
      h('span', { class: 'home-stat' }, `Lv.${level}`));
    hero.replaceChildren(
      h('div', { class: 'home-say' }, `${state.profile.name || ''} ${CHAR_NAMES[ch]}`.trim()),
      h('div', { class: `home-cat${scene === 1 ? ' sea' : ''}` }, drawAvatar(ch, equipped, 168)));
    panel.replaceChildren(
      h('div', { class: 'av-tabs', role: 'tablist' }, SLOTS.map(slot =>
        h('button', {
          class: slot === lastSlot ? 'on' : '', role: 'tab', 'aria-selected': slot === lastSlot ? 'true' : 'false',
          onclick: () => { lastSlot = slot; sfx.play('tap'); render(); },
        }, SLOT_NAMES[slot]))),
      h('div', { class: 'av-grid' }, tiles),
      h('p', { class: 'av-help' }, '눌러서 사거나 입어 봐. 입은 걸 다시 누르면 벗어.'));
    swap.textContent = `${CHAR_NAMES[ch === 'cat' ? 'blocky' : 'cat']}로 바꾸기`;
  }

  // 새 옷을 입으면 폴짝 뛰고, 샀을 때는 별이 터진다
  function celebrate(bought) {
    const art = hero.querySelector('.avatar-svg');
    if (!calm()) art.animate([{ transform: 'none' }, { transform: 'translateY(-24px) rotate(-5deg)' }, { transform: 'scale(1.06, .93)' }, { transform: 'none' }], { duration: 500, iterations: bought ? 2 : 1, easing: 'ease-out' });
    if (!bought) return;
    const b = art.getBoundingClientRect();
    burst(b.left + b.width / 2, b.top + b.height / 2, { shape: 'star', count: 34, power: 1.5 });
  }

  async function tap(item) {
    if (busy) return;
    const ch = state.profile.character;
    if (isOwned(state, item.id)) {
      const on = state.avatar.equipped[ch][item.slot] === item.id;
      equip(state, on ? null : item.id, item.slot);
      app.save();
      sfx.play('tap');
      render();
      if (!on) celebrate(false);
      return;
    }
    const c = canBuy(state, item.id);
    if (!c.ok) { sfx.play('bad'); toast(c.reason); return; }
    busy = true;
    try {
      const yes = await confirmDialog(`${item.icon} ${item.name}을(를) ⭐ ${item.price}개로 살까?`, { ok: '살래!', cancel: '아니' });
      if (!yes || !root.isConnected) return;
      if (!canBuy(state, item.id).ok) return;
      buy(state, item.id);
      equip(state, item.id, item.slot);
      app.save();
      sfx.play('win');
      toast(`${item.name} 득템! 바로 입었어 ✨`);
      render();
      celebrate(true);
    } finally { busy = false; }
  }

  async function switchCharacter() {
    if (busy) return;
    const next = state.profile.character === 'blocky' ? 'cat' : 'blocky';
    busy = true;
    try {
      const yes = await confirmDialog(`${CHAR_NAMES[next]}(으)로 바꿀까? 별, 레벨, 아이템은 그대로 남아 있어.`, { ok: '바꿀래!', cancel: '아니' });
      if (!yes || !root.isConnected) return;
      state.profile.character = next;
      app.save();
      sfx.play('tap');
      render();
    } finally { busy = false; }
  }

  render();
  return clearFx;
}
