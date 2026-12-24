import { app } from '../../app.js';
import { h, toast } from '../dom.js';
import { go } from '../router.js';
import { drawAvatar } from '../avatar-svg.js';
import { sfx } from '../sfx.js';
import { burst, calm, clear as clearFx } from '../fx.js';
import { currentScene, scenePage } from '../scene.js';
import { FRIENDS, GROUP_NAMES, setFriend } from '../../core/avatar.js';

export function characterPicker(selected, onPick) {
  const cards = FRIENDS.map(f => {
    const card = h('button', { class: `card${selected === f.id ? ' sel' : ''}`, onclick: () => { cards.forEach(x => x.classList.remove('sel')); card.classList.add('sel'); onPick(f.id); } },
      drawAvatar(f.id, {}, 60), h('b', {}, f.name));
    return card;
  });
  return h('div', { class: 'char-pick' }, cards);
}

// 고양이 / 블록 친구 탭. onChange(묶음)으로 목록을 바꾼다
export function groupTabs(current, onChange) {
  const tabs = Object.entries(GROUP_NAMES).map(([id, name]) => h('button', { role: 'tab', onclick: () => { sfx.play('tap'); show(id); onChange(id); } }, name));
  const show = id => Object.keys(GROUP_NAMES).forEach((k, i) => { tabs[i].classList.toggle('on', k === id); tabs[i].setAttribute('aria-selected', String(k === id)); });
  show(current);
  return h('div', { class: 'av-tabs av-groups', role: 'tablist' }, tabs);
}

export function onboardingScreen(el) {
  let character = null;
  const { scene } = currentScene();
  const say = h('div', { class: 'home-say' }, '반가워! 누구랑 모험을 떠날래?');
  const stage = h('div', { class: 'ob-stage' });
  const name = h('input', { class: 'input', id: 'ob-name', placeholder: '이름 또는 별명', maxlength: '12', autocomplete: 'off' });
  const tiles = FRIENDS.map(({ id: c, name: label }) => h('button', { class: 'av-item', 'aria-pressed': 'false', onclick: () => pick(c) },
    h('span', { class: 'av-look' }, drawAvatar(c, {}, 60)), h('b', {}, label)));

  const showGroup = ch => FRIENDS.forEach((f, i) => { tiles[i].hidden = f.character !== ch; });
  showGroup('cat');

  // 고르기 전에는 셋이 나란히, 고르면 그 친구만 크게 선다
  const stand = (c, size) => h('div', { class: `home-cat${scene === 1 ? ' sea' : ''}` }, drawAvatar(c, {}, size));
  stage.append(stand('tuxedo', 100), stand('cat', 118), stand('blocky', 100));

  function pick(c) {
    sfx.play('tap');
    if (character === c) return;
    character = c;
    FRIENDS.forEach(({ id: k }, i) => {
      tiles[i].classList.toggle('on', k === c);
      tiles[i].setAttribute('aria-pressed', String(k === c));
    });
    say.textContent = '좋아, 나랑 같이 가자!';
    stage.replaceChildren(stand(c, 150));
    const art = stage.querySelector('.avatar-svg');
    if (!calm()) art.animate([{ transform: 'none' }, { transform: 'translateY(-24px) rotate(-5deg)' }, { transform: 'scale(1.06, .93)' }, { transform: 'none' }], { duration: 500, easing: 'ease-out' });
    const b = art.getBoundingClientRect();
    burst(b.left + b.width / 2, b.top + b.height / 2, { shape: 'star', count: 20, power: 1.2 });
  }

  function start() {
    if (!character) return toast('캐릭터를 골라 줘!');
    app.state.profile.name = name.value.trim() || '친구';
    setFriend(app.state, character);
    app.save();
    go('#placement'); // 처음엔 수준 진단부터(건너뛸 수 있음)
  }

  el.append(scenePage(scene, 1000,
    h('div', { class: 'ob-title' }, h('h1', {}, '단어 냥이'), h('p', {}, '매일 조금씩, 게임으로 익히는 영어 단어')),
    h('div', { class: 'home-hero ob-hero' }, say, stage),
    h('div', { class: 'home-panel' }, h('b', { class: 'ob-label' }, '내 캐릭터 고르기'), groupTabs('cat', showGroup), h('div', { class: 'ob-pick' }, tiles)),
    h('div', { class: 'home-panel' }, h('label', { class: 'ob-label', for: 'ob-name' }, '이름'), name),
    h('div', { class: 'spacer' }),
    h('button', { class: 'home-start', onclick: start }, '시작하기')));
  return clearFx;
}
