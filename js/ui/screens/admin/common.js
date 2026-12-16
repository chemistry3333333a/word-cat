import { h } from '../../dom.js';
import { go } from '../../router.js';

export function header(title, back = '#admin/home') {
  return h('div', { class: 'topbar' }, h('button', { class: 'back', onclick: () => go(back) }, '←'), h('h2', { class: 'grow' }, title));
}

export function seg(options, value, onChange) {
  const wrap = h('div', { class: 'seg' });
  const render = v => wrap.replaceChildren(...options.map(([val, label]) =>
    h('button', { class: val === v ? 'on' : '', onclick: () => { render(val); onChange(val); } }, label)));
  render(value);
  return wrap;
}

export function stepper(value, { min = 0, max = 50, step = 1, unit = '' }, onChange) {
  let v = value;
  const out = h('span', { class: 'v' }, `${v}${unit}`);
  const set = nv => { v = Math.max(min, Math.min(max, nv)); out.textContent = `${v}${unit}`; onChange(v); };
  return h('div', { class: 'stepper' },
    h('button', { class: 'btn btn-small', onclick: () => set(v - step) }, '−'), out,
    h('button', { class: 'btn btn-small', onclick: () => set(v + step) }, '+'));
}

export function toggle(label, checked, onChange) {
  const input = h('input', { type: 'checkbox', style: { width: '22px', height: '22px' } });
  input.checked = !!checked;
  input.addEventListener('change', () => onChange(input.checked));
  return h('label', { class: 'switch' }, h('span', {}, label), input);
}
