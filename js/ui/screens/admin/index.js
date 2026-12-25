import { app } from '../../../app.js';
import { h } from '../../dom.js';
import { go } from '../../router.js';
import { header } from './common.js';
import { pinScreen } from './pin.js';
import { listsScreen, listScreen } from './lists.js';
import { goalsScreen, settingsScreen } from './goals.js';
import { recordsScreen } from './records.js';
import { backupScreen } from './backup.js';
import { backupDue } from '../../../core/stats.js';

let unlocked = false;
export const isAdminUnlocked = () => unlocked;

const PAGES = { home: menuScreen, lists: listsScreen, list: listScreen, goals: goalsScreen, records: recordsScreen, backup: backupScreen, settings: settingsScreen };

function menuScreen(el) {
  const item = (emoji, title, sub, href, alert) => h('button', { class: `btn game-card${alert ? ' dot-alert' : ''}`, onclick: () => go(href) },
    h('span', { class: 'e' }, emoji), h('span', { class: 'grow' }, h('div', { class: 't' }, title), h('div', { class: 'r' }, sub)));
  el.append(h('div', { class: 'screen' },
    header('관리자 메뉴', '#home'),
    item('📚', '단어장', '단어 넣기 · 공부할 단어장 · 복습 범위', '#admin/lists'),
    item('🎯', '하루 목표', '단어 수 · 시간 · 판 수', '#admin/goals'),
    item('📊', '기록 확인', '이번 주 변화 · 정답률 · 약한 단어', '#admin/records'),
    item('💾', '백업', backupDue(app.state, app.today()) ? '백업할 때예요!' : '파일로 저장 · 불러오기', '#admin/backup', backupDue(app.state, app.today())),
    item('⚙️', '기타 설정', '소리 · 진동 · 캐릭터 · 비밀번호 · 초기화', '#admin/settings')));
}

export function adminScreen(el, params, query) {
  if (params.page === 'pin' && unlocked) {
    pinScreen(el, 'create', () => go('#admin/settings'));
    return relock;
  }
  const page = PAGES[params.page] ? params.page : 'home';
  if (!unlocked) {
    pinScreen(el, app.state.settings.pin ? 'enter' : 'create', () => { unlocked = true; go(location.hash); });
    return relock;
  }
  PAGES[page](el, query);
  return relock;
}

// 관리자 메뉴 밖으로 나가면 다시 잠금
function relock() {
  document.querySelectorAll('.modal-back').forEach(x => x.remove()); // 화면을 떠나면 열려 있던 창도 닫는다
  setTimeout(() => { if (!location.hash.startsWith('#admin')) unlocked = false; }, 0);
}
