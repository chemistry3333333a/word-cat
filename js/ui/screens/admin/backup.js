import { app } from '../../../app.js';
import { h, toast, confirmDialog } from '../../dom.js';
import { go } from '../../router.js';
import { header } from './common.js';
import { serializeBackup, parseBackup } from '../../../core/store.js';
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
    backupDue(app.state, app.today()) ? h('div', { class: 'banner gold' }, '💾 백업한 지 7일이 지났어요') : null,
    h('div', { class: 'card col' },
      h('b', {}, '백업 파일 저장'),
      h('div', { class: 'muted' }, `학습 기록은 이 기기의 브라우저에만 저장돼요. 기기를 바꾸거나 브라우저 데이터를 지우기 전에 꼭 백업해 주세요.${s.lastBackupAt ? ` (마지막 백업: ${s.lastBackupAt})` : ''}`),
      h('button', {
        class: 'btn btn-primary', onclick: () => {
          const today = app.today();
          s.lastBackupAt = today;
          app.save();
          const blob = new Blob([serializeBackup(app.state)], { type: 'application/json' });
          const a = h('a', { href: URL.createObjectURL(blob), download: `eng-word-backup-${today}.json` });
          document.body.append(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          toast('백업 파일을 저장했어요');
        },
      }, '💾 백업 파일 저장')),
    h('div', { class: 'card col' },
      h('b', {}, '백업 불러오기'),
      h('div', { class: 'muted' }, '저장해 둔 백업 파일(.json)을 고르세요.'),
      h('button', { class: 'btn', onclick: () => file.click() }, '📂 파일 고르기'), file)));
}
