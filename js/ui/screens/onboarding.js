import { app } from '../../app.js';
import { h, toast } from '../dom.js';
import { go } from '../router.js';
import { drawAvatar } from '../avatar-svg.js';

export function characterPicker(selected, onPick) {
  const cards = ['cat', 'blocky'].map(c => {
    const card = h('div', { class: `card${selected === c ? ' sel' : ''}`, onclick: () => { cards.forEach(x => x.classList.remove('sel')); card.classList.add('sel'); onPick(c); } },
      h('div', { class: 'avatar', style: { width: '110px', height: '110px', margin: '0 auto' } }, drawAvatar(c, {}, 110)),
      h('div', { style: { fontWeight: 800, marginTop: '6px' } }, c === 'cat' ? '귀여운 고양이' : '블록 친구'));
    return card;
  });
  return h('div', { class: 'char-pick' }, cards);
}

export function onboardingScreen(el) {
  let character = null;
  const name = h('input', { class: 'input', placeholder: '이름 또는 별명', maxlength: '12' });
  el.append(h('div', { class: 'screen' },
    h('h2', { class: 'center', style: { marginTop: '24px' } }, '반가워! 😺'),
    h('p', { class: 'center muted' }, '매일 조금씩, 게임으로 영어 단어를 익혀 보자.'),
    h('div', { class: 'field' }, h('label', {}, '이름'), name),
    h('div', { class: 'field' }, h('label', {}, '내 캐릭터 고르기'), characterPicker(null, c => (character = c))),
    h('div', { class: 'spacer' }),
    h('button', {
      class: 'btn btn-primary btn-big', onclick: () => {
        if (!character) return toast('캐릭터를 골라 줘!');
        app.state.profile.name = name.value.trim() || '친구';
        app.state.profile.character = character;
        app.save();
        go('#home');
      },
    }, '시작하기')));
}
