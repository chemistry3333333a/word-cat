import { app } from '../../../app.js';
import { h, toast, confirmDialog } from '../../dom.js';
import { go } from '../../router.js';
import { header, seg } from './common.js';
import { saveBackupFile } from '../../backup-file.js';
import { parseBackup } from '../../../core/store.js';
import { backupDue } from '../../../core/stats.js';

export function backupScreen(el) {
  const s = app.state.settings;
  const file = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } });
  file.addEventListener('change', async () => {
    const f = file.files[0];
    if (!f) return;
    const r = parseBackup(await f.text());
    file.value = '';
    if (!r.ok) return toast(r.error, 2500);
    if (!(await confirmDialog('지금 기록이 이 백업 파일의 내용으로 바뀌어요. 계속할까요?', { ok: '불러오기' }))) return;
    app.replaceState(r.state);
    toast('백업을 불러왔어요');
    go('#admin/home');
  });
  el.append(h('div', { class: 'screen' },
    header('백업'),
    backupDue(app.state, app.today()) ? h('div', { class: 'banner gold' }, '💾 백업할 때가 됐어요') : null,
    h('div', { class: 'card col' },
      h('b', {}, '백업 파일 저장'),
      h('div', { class: 'muted' }, `학습 기록은 이 기기의 브라우저에만 저장돼요. 기기를 바꾸거나 브라우저 데이터를 지우기 전에 꼭 백업해 주세요.${s.lastBackupAt ? ` (마지막 백업: ${s.lastBackupAt})` : ''}`),
      h('button', { class: 'btn btn-primary', onclick: async () => { if (await saveBackupFile()) go('#admin/backup', { replace: true }); } }, '💾 백업 파일 저장'),
      h('div', { class: 'muted' }, '휴대폰에서는 저장할 곳을 고르는 창이 떠요. 구글 드라이브나 "파일"에 저장해 두면 폰을 바꿔도 안전해요.')),
    h('div', { class: 'card col' },
      h('b', {}, '자동 백업 알림'),
      h('div', { class: 'muted' }, '공부를 마치면 백업 파일을 저장하자고 알려 줘요.'),
      seg([[1, '매일'], [3, '3일마다'], [7, '7일마다'], [0, '끄기']], s.backupEvery ?? 1, v => { s.backupEvery = v; app.save(); toast(v ? '알림 주기를 바꿨어요' : '자동 백업 알림을 껐어요'); })),
    h('div', { class: 'card col' },
      h('b', {}, '백업 불러오기'),
      h('div', { class: 'muted' }, '저장해 둔 백업 파일(.json)을 고르세요.'),
      h('button', { class: 'btn', onclick: () => file.click() }, '📂 파일 고르기'), file)));
}
