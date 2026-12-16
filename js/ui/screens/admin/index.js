// 자리표시 — Task 15/16에서 관리자 메뉴로 교체
import { h } from '../../dom.js';
import { go } from '../../router.js';
export function adminScreen(el) {
  el.append(h('div', { class: 'screen' }, h('div', { class: 'topbar' }, h('button', { class: 'back', onclick: () => go('#home') }, '←'), h('h2', { class: 'grow' }, '관리자')), h('p', { class: 'muted' }, '준비 중')));
}
