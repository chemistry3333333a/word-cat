// 자리표시 — Task 14에서 꾸미기 화면으로 교체
import { h } from '../dom.js';
import { go } from '../router.js';
export function avatarScreen(el) {
  el.append(h('div', { class: 'screen' }, h('div', { class: 'topbar' }, h('button', { class: 'back', onclick: () => go('#home') }, '←'), h('h2', { class: 'grow' }, '내 캐릭터')), h('p', { class: 'muted' }, '꾸미기는 곧 열려요!')));
}
