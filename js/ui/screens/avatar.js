// 내 캐릭터 — 꾸미기 + 아이템 상점
import { app } from '../../app.js';
import { h, toast, confirmDialog } from '../dom.js';
import { go } from '../router.js';
import { drawAvatar } from '../avatar-svg.js';
import { sfx } from '../sfx.js';
import { SLOTS, SLOT_NAMES, ensureAvatar, itemsFor, canBuy, buy, equip, isOwned, availableStars, currentLevel } from '../../core/avatar.js';

const CHAR_NAMES = { cat: '고양이', blocky: '블록 친구' };
const SLOT_ICONS = { hat: '🎩', face: '👓', body: '👕', hand: '✋' };
let lastSlot = 'hat'; // 화면을 다시 열어도 마지막 탭 유지

export function avatarScreen(el) {
  const { state } = app;
  let busy = false;

  const root = h('div', { class: 'screen avatar-screen' });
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
      const status = on ? '착용 중' : owned ? '갖고 있어' : locked ? `🔒 Lv.${item.unlockLevel}` : `⭐ ${item.price}`;
      const cls = ['card', 'item', owned && 'owned', on && 'equipped', locked && 'locked', poor && 'poor'].filter(Boolean).join(' ');
      return h('button', { class: cls, onclick: () => tap(item) },
        h('div', { class: 'ico' }, item.icon),
        h('div', { class: 'item-name' }, item.name),
        h('div', { class: 'item-status' }, status));
    });

    root.replaceChildren(
      h('div', { class: 'topbar' },
        h('button', { class: 'back', 'aria-label': '뒤로', onclick: () => go('#home') }, '←'),
        h('h2', { class: 'grow' }, '내 캐릭터'),
        h('span', { class: 'stat' }, `⭐ ${stars}`),
        h('span', { class: 'stat' }, `Lv.${level}`)),
      h('div', { class: 'avatar-stage' },
        h('div', { class: 'avatar avatar-big' }, drawAvatar(ch, equipped, 200)),
        h('div', { class: 'avatar-name' }, `${state.profile.name || ''} ${CHAR_NAMES[ch]}`.trim())),
      h('div', { class: 'slot-tabs', role: 'tablist' }, SLOTS.map(slot =>
        h('button', {
          class: `slot-tab${slot === lastSlot ? ' on' : ''}`, role: 'tab', 'aria-selected': slot === lastSlot ? 'true' : 'false',
          onclick: () => { lastSlot = slot; sfx.play('tap'); render(); },
        }, h('span', { class: 'e' }, SLOT_ICONS[slot]), SLOT_NAMES[slot]))),
      h('div', { class: 'item-grid' }, tiles),
      h('p', { class: 'muted center avatar-help' }, '아이템을 눌러서 사거나 입어 봐! 입은 걸 다시 누르면 벗어.'),
      h('button', { class: 'btn', onclick: switchCharacter }, `🔄 캐릭터 바꾸기 (${CHAR_NAMES[ch === 'cat' ? 'blocky' : 'cat']})`));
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
}
