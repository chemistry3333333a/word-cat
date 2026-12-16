import { todayKey } from './date.js';

export const STORAGE_KEY = 'eng-word-state';
export const VERSION = 1;

export function createState(today = todayKey()) {
  return {
    version: VERSION,
    profile: { name: '', character: null, createdAt: today },
    settings: {
      pin: null, sound: true, vibrate: true,
      goal: { mode: 'words', newWords: 20, reviewWords: 20, minutes: 15, rounds: 5, newCap: 20 },
      activeListId: 'basic', reviewScope: 'mix', basicStartStage: 'e5', lastBackupAt: null,
    },
    lists: {
      basic: { id: 'basic', name: '기본 단어장', skipLearn: false, builtin: true },
      fav: { id: 'fav', name: '⭐ 내 단어장', skipLearn: true, builtin: true, keys: [] },
    },
    customWords: {},
    progress: {},
    days: {},
    stats: { xp: 0, stars: 0, starsSpent: 0, streak: 0, lastGoalDay: null, best: {}, chests: [], bossWins: [] },
    avatar: { owned: { cat: [], blocky: [] }, equipped: { cat: {}, blocky: {} } },
  };
}

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);

function deepMerge(base, raw) {
  if (!isObj(raw)) return base;
  const out = { ...base };
  for (const [k, v] of Object.entries(raw)) {
    out[k] = isObj(v) && isObj(base[k]) ? deepMerge(base[k], v) : v;
  }
  return out;
}

export function migrate(raw) {
  const today = raw?.profile?.createdAt || todayKey();
  const merged = deepMerge(createState(today), raw);
  merged.version = VERSION;
  return merged;
}

export function loadState(storage = globalThis.localStorage, today = todayKey()) {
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

export function saveState(state, storage = globalThis.localStorage) {
  storage?.setItem(STORAGE_KEY, JSON.stringify(state));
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
