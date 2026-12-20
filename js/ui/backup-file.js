// 백업 파일 한 번에 저장: 폰에서는 공유 창(구글 드라이브·파일·카카오톡 등에 저장), 안 되면 다운로드 폴더로
import { app } from '../app.js';
import { serializeBackup } from '../core/store.js';
import { toast } from './dom.js';

export async function saveBackupFile() {
  const today = app.today();
  const name = `eng-word-backup-${today}.json`;
  const text = serializeBackup(app.state);
  const file = typeof File === 'function' ? new File([text], name, { type: 'application/json' }) : null;
  const done = how => {
    app.state.settings.lastBackupAt = today;
    app.state.settings.backupSnoozed = null;
    app.save();
    toast(how === 'share' ? '백업 파일을 보냈어요' : '백업 파일을 저장했어요 (다운로드 폴더)');
    return true;
  };
  // 공유 창: 휴대폰에서 파일을 원하는 곳에 저장할 수 있다
  if (file && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: '단어 냥이 백업' });
      return done('share');
    } catch (e) {
      if (e?.name === 'AbortError') { toast('저장을 취소했어요'); return false; }
      // 공유가 막혀 있으면 아래 다운로드로
    }
  }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return done('download');
}
