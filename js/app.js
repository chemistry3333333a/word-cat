// 앱 전체가 공유하는 컨텍스트
import { loadState, saveState, requestPersist } from './core/store.js';
import { todayKey } from './core/date.js';
import { buildBasicIndex, STAGES } from './core/words.js';
import { setSfxSettings } from './ui/sfx.js';
import { setFxSettings } from './ui/fx.js';

export const app = {
  state: null,
  basicIndex: new Map(),
  today: () => todayKey(),
  save() { saveState(this.state); },
  lastResult: null, // 결과 화면에 넘길 값
  lastPlay: null,   // '한 판 더'용 라우트 id
  replaceState(s) { this.state = s; setSfxSettings(s.settings); setFxSettings(s.settings); this.save(); },
};

export async function initApp() {
  app.state = loadState(globalThis.localStorage, todayKey());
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
