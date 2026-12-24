import { todayKey } from './date.js';

export const STORAGE_KEY = 'eng-word-state';
export const VERSION = 1;

export function createState(today = todayKey()) {
  return {
    version: VERSION,
    profile: { name: '', character: null, breed: null, block: null, createdAt: today },
    settings: {
      pin: null, sound: true, vibrate: true, autoSpeak: true,
      goal: { mode: 'words', newWords: 20, reviewWords: 20, minutes: 15, rounds: 5, newCap: 20 },
      activeListId: 'basic', reviewScope: 'mix', basicStartStage: 'e5', lastBackupAt: null, backupEvery: 1, backupSnoozed: null,
    },
    lists: {
      basic: { id: 'basic', name: '기본 단어장', skipLearn: false, builtin: true },
      fav: { id: 'fav', name: '⭐ 내 단어장', skipLearn: true, builtin: true, keys: [] },
    },
    customWords: {},
    progress: {},
    days: {},
    stats: { xp: 0, stars: 0, starsSpent: 0, streak: 0, lastGoalDay: null, shields: 1, shieldedTo: null, best: {}, chests: [], bossWins: [], mapStops: {}, gameMap: {} },
    avatar: { owned: { cat: [], blocky: [] }, equipped: { cat: {}, blocky: {} } },
  };
}

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

const kind = v => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);

// raw를 기본값 위에 깊게 병합. 기본값과 타입이 다른 값은 버린다(null 기본값 자리는 원시값 허용).
function deepMerge(base, raw) {
  if (!isObj(raw)) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(raw)) {
    if (!(k in base)) out[k] = v;
    else if (isObj(base[k])) { if (isObj(v)) out[k] = deepMerge(base[k], v); }
    else if (base[k] === null) { if (v === null || !isObj(v)) out[k] = v; }
    else if (kind(v) === kind(base[k])) out[k] = v;
  }
  return out;
}

const PROGRESS_DEFAULT = { status: 'new', right: 0, wrong: 0, confused: 0, lastSeen: null, learnedOn: null, lastWrongOn: null, skipped: false };

export function migrate(raw) {
  const today = raw?.profile?.createdAt || todayKey();
  const merged = deepMerge(createState(today), raw);
  for (const [k, p] of Object.entries(merged.progress)) merged.progress[k] = deepMerge(PROGRESS_DEFAULT, p);
  merged.version = VERSION;
  return merged;
}

// 일부 브라우저(시크릿 모드 등)는 localStorage에 손대기만 해도 오류를 낸다. 그래도 앱은 새 상태로 열린다
const browserStorage = () => { try { return globalThis.localStorage; } catch { return null; } };

export function loadState(storage = browserStorage(), today = todayKey()) {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    if (!text) return createState(today);
    const raw = JSON.parse(text);
    if (!isObj(raw)) return createState(today);
    return migrate(raw);
  } catch {
    return createState(today);
  }
}

// 저장 공간이 가득 찼거나 막혀 있으면 false (앱은 멈추지 않고 계속된다)
export function saveState(state, storage = browserStorage()) {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function serializeBackup(state) {
  return JSON.stringify({ app: 'eng-word', version: VERSION, exportedAt: new Date().toISOString(), state });
}

export function parseBackup(text) {
  let data;
  try { data = JSON.parse(text); } catch { return { ok: false, error: '파일을 읽을 수 없어요.' }; }
  if (!isObj(data) || data.app !== 'eng-word' || !isObj(data.state)) {
    return { ok: false, error: '이 파일은 백업 파일이 아니에요.' };
  }
  return { ok: true, state: migrate(data.state) };
}

export async function requestPersist() {
  try { return Boolean(await globalThis.navigator?.storage?.persist?.()); } catch { return false; }
}
