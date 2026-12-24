import { app } from '../../../app.js';
import { h, toast, confirmDialog } from '../../dom.js';
import { go } from '../../router.js';
import { header, seg, stepper, toggle } from './common.js';
import { createState } from '../../../core/store.js';
import { setSfxSettings } from '../../sfx.js';
import { setFxSettings } from '../../fx.js';
import { friendOf, setFriend } from '../../../core/avatar.js';
import { characterPicker } from '../onboarding.js';

export function goalsScreen(el) {
  const g = app.state.settings.goal;
  const save = () => app.save();
  const body = h('div', { class: 'col' });
  const row = (label, node) => h('div', { class: 'switch' }, h('span', {}, label), node);
  const draw = () => {
    const parts = [];
    if (g.mode === 'words') {
      parts.push(row('새 단어', stepper(g.newWords, { min: 0, max: 50, step: 5, unit: '개' }, v => { g.newWords = v; g.newCap = Math.max(g.newCap, v); save(); })));
      parts.push(row('복습', stepper(g.reviewWords, { min: 0, max: 50, step: 5, unit: '개' }, v => { g.reviewWords = v; save(); })));
    } else if (g.mode === 'minutes') {
      parts.push(row('하루 시간', stepper(g.minutes, { min: 5, max: 60, step: 5, unit: '분' }, v => { g.minutes = v; save(); })));
    } else {
      parts.push(row('하루 판 수', stepper(g.rounds, { min: 1, max: 20, unit: '판' }, v => { g.rounds = v; save(); })));
    }
    parts.push(row('하루 새 단어 상한', stepper(g.newCap, { min: 0, max: 50, step: 5, unit: '개' }, v => { g.newCap = v; if (g.newWords > v) g.newWords = v; save(); draw(); })));
    parts.push(h('div', { class: 'muted' }, '상한까지 배우면 바로 시작·랜덤에는 복습 게임만 나와요. 아이가 배우기 게임을 직접 고르면 보너스로 더 배울 수 있어요.'));
    if (g.reviewWords) parts.push(h('div', { class: 'muted' }, `복습할 날이 된 단어가 ${Math.max(10, g.reviewWords)}개를 넘게 밀리면 새 단어를 절반으로, ${Math.max(10, g.reviewWords) * 2}개를 넘으면 4분의 1로 줄이고, ${Math.max(10, g.reviewWords) * 5}개를 넘으면 잠시 쉬어요. 줄인 만큼 복습을 더 해요. 다 따라잡으면 저절로 돌아와요.`));
    body.replaceChildren(...parts);
  };
  draw();
  el.append(h('div', { class: 'screen' },
    header('하루 목표'),
    h('div', { class: 'card col' },
      h('b', {}, '목표 방식'),
      seg([['words', '단어 수'], ['minutes', '시간'], ['rounds', '판 수']], g.mode, v => { g.mode = v; save(); draw(); }),
      body)));
}

export function settingsScreen(el) {
  const s = app.state.settings;
  el.append(h('div', { class: 'screen' },
    header('기타 설정'),
    h('div', { class: 'card' },
      toggle('효과음', s.sound, v => { s.sound = v; setSfxSettings(s); app.save(); }),
      toggle('화면 효과 (종이 폭죽 등)', s.effects !== false, v => { s.effects = v; setFxSettings(s); app.save(); }),
      toggle('진동', s.vibrate, v => { s.vibrate = v; setSfxSettings(s); app.save(); }),
      toggle('🔊 영어 자동 읽기', s.autoSpeak !== false, v => { s.autoSpeak = v; app.save(); })),
    h('div', { class: 'card col' },
      h('b', {}, '캐릭터 바꾸기'),
      h('div', { class: 'muted' }, '별, 레벨, 아이템은 그대로 남아요.'),
      characterPicker(friendOf(app.state).id, id => { setFriend(app.state, id); app.save(); toast('캐릭터를 바꿨어요'); })),
    h('div', { class: 'card col' },
      h('b', {}, '아이 이름'),
      (() => { const i = h('input', { class: 'input', value: app.state.profile.name, maxlength: '12' }); i.addEventListener('change', () => { app.state.profile.name = i.value.trim(); app.save(); toast('저장했어요'); }); return i; })()),
    h('div', { class: 'card col' },
      h('b', {}, '아이 생일'),
      h('div', { class: 'muted' }, '생일에 냥이가 축하해 줘요. 비워 두면 축하하지 않아요.'),
      birthdayPicker()),
    h('button', { class: 'btn', onclick: () => go('#admin/pin') }, '🔒 비밀번호 바꾸기'),
    h('button', {
      class: 'btn btn-danger', onclick: async () => {
        if (!(await confirmDialog('모든 학습 기록, 단어장, 별, 캐릭터가 지워져요. 계속할까요?', { ok: '계속' }))) return;
        const typed = prompt('정말 초기화하려면 "초기화"라고 입력하세요');
        if (typed !== '초기화') return toast('초기화를 취소했어요');
        app.replaceState(createState(app.today()));
        toast('초기화했어요');
        go('#home');
      },
    }, '전체 초기화')));
}

// 생일: 월·일 고르기 → profile.birthday = 'MM-DD' (둘 다 골라야 저장)
function birthdayPicker() {
  const [m0, d0] = (app.state.profile.birthday || '-').split('-');
  const opt = (n, cur, unit) => h('option', { value: String(n).padStart(2, '0'), selected: String(n).padStart(2, '0') === cur }, `${n}${unit}`);
  const month = h('select', { class: 'input', 'aria-label': '생일 월' }, h('option', { value: '' }, '월'), Array.from({ length: 12 }, (_, i) => opt(i + 1, m0, '월')));
  const day = h('select', { class: 'input', 'aria-label': '생일 일' }, h('option', { value: '' }, '일'), Array.from({ length: 31 }, (_, i) => opt(i + 1, d0, '일')));
  const save = () => {
    const v = month.value && day.value ? `${month.value}-${day.value}` : null;
    if (v === (app.state.profile.birthday || null) || (!v && (month.value || day.value))) return;
    app.state.profile.birthday = v;
    app.save(); toast(v ? '생일을 저장했어요' : '생일을 지웠어요');
  };
  month.addEventListener('change', save); day.addEventListener('change', save);
  return h('div', { class: 'row' }, month, day);
}
