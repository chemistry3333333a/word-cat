// 앱 전체가 공유하는 컨텍스트
import { loadState, saveState, requestPersist } from './core/store.js';
import { todayKey } from './core/date.js';
import { buildBasicIndex, STAGES } from './core/words.js';
import { setSfxSettings } from './ui/sfx.js';
import { setFxSettings } from './ui/fx.js';
import { toast } from './ui/dom.js';

// 저장에 실패하면 알려 준다(같은 알림이 판마다 쏟아지지 않게 1분에 한 번)
let warnedAt = 0;
function warnSaveFailed() {
  if (Date.now() - warnedAt < 60000) return;
  warnedAt = Date.now();
  toast('기록을 저장하지 못했어요. 저장 공간을 확인하거나 ⚙️ → 백업 파일 저장을 해 주세요.', 4500);
}

export const app = {
  state: null,
  basicIndex: new Map(),
  today: () => todayKey(),
  save() { const ok = saveState(this.state); if (!ok) warnSaveFailed(); return ok; },
  lastResult: null, // 결과 화면에 넘길 값
  lastPlay: null,   // '한 판 더'용 라우트 id
  replaceState(s) { this.state = s; setSfxSettings(s.settings); setFxSettings(s.settings); this.save(); },
};

export async function initApp() {
  app.state = loadState(undefined, todayKey());
  setSfxSettings(app.state.settings);
  setFxSettings(app.state.settings);
  const stages = {};
  await Promise.all(STAGES.map(async st => {
    try {
      const r = await fetch(`data/words-${st}.json`);
      stages[st] = r.ok ? await r.json() : [];
    } catch { stages[st] = []; }
  }));
  app.basicIndex = buildBasicIndex(stages);
  if (!app.state.settings.persistAsked) {
    app.state.settings.persistAsked = true;
    requestPersist();
    app.save();
  }
  return app;
}
