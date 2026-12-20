import { app } from '../../../app.js';
import { h, toast } from '../../dom.js';
import { go } from '../../router.js';
import { header } from './common.js';
import { lockLeft, pinFailed, pinPassed, MAX_FAILS } from '../../../core/pin-lock.js';

// mode: 'enter' (확인) | 'create' (새로 만들기). onOk() 호출
export function pinScreen(el, mode, onOk) {
  let stage = mode === 'create' ? 'new' : 'enter';
  let entered = '', first = '';
  const title = h('h3', { class: 'center' });
  const dots = h('div', { class: 'pin-dots' });
  const msg = h('div', { class: 'center muted' });
  const setTitle = () => { title.textContent = stage === 'enter' ? '비밀번호 4자리를 입력하세요' : stage === 'new' ? '새 비밀번호 4자리를 만드세요' : '한 번 더 입력하세요'; };
  const draw = () => dots.replaceChildren(...[0, 1, 2, 3].map(i => h('i', { class: i < entered.length ? 'on' : '' })));
  const submit = () => {
    if (stage === 'enter') {
      const left = lockLeft();
      if (left) { msg.textContent = `잠시 후 다시 시도하세요 (${Math.ceil(left / 1000)}초).`; entered = ''; draw(); return; }
      if (entered === app.state.settings.pin) { pinPassed(); onOk(); return; }
      const r = pinFailed();
      msg.textContent = r.locked ? `${MAX_FAILS}번 틀렸어요. 30초 뒤에 다시 시도하세요.` : `비밀번호가 달라요 (${r.fails}/${MAX_FAILS})`;
    } else if (stage === 'new') { first = entered; stage = 'again'; msg.textContent = ''; }
    else if (entered === first) { app.state.settings.pin = entered; app.save(); toast('비밀번호를 저장했어요'); onOk(); return; }
    else { stage = 'new'; msg.textContent = '두 번 입력한 값이 달라요. 처음부터 다시 해 주세요.'; }
    entered = ''; setTitle(); draw();
  };
  const press = k => {
    if (k === '⌫') entered = entered.slice(0, -1);
    else if (entered.length < 4) entered += k;
    draw();
    if (entered.length === 4) setTimeout(submit, 120);
  };
  setTitle(); draw();
  // 새로 고쳐서 들어와도 잠금이 남아 있으면 알려 준다
  if (stage === 'enter' && lockLeft()) msg.textContent = `잠시 후 다시 시도하세요 (${Math.ceil(lockLeft() / 1000)}초).`;
  el.append(h('div', { class: 'screen' },
    header('관리자', '#home'),
    h('div', { class: 'muted center' }, '부모님용 메뉴예요'),
    title, dots, msg,
    h('div', { class: 'keypad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(k =>
      k ? h('button', { class: 'btn', onclick: () => press(k) }, k) : h('span'))),
    mode === 'create' && app.state.settings.pin ? h('button', { class: 'btn', onclick: () => go('#admin/home') }, '취소') : null));
}
