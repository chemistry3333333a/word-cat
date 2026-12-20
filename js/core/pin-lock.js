// 관리자 비밀번호 잠금: 5번 틀리면 30초 잠근다. 새로 고쳐도 풀리지 않게 기기에 따로 저장한다(백업에는 안 들어감)
const KEY = 'eng-word-pin-lock';
export const MAX_FAILS = 5;
export const LOCK_MS = 30000;

const store = () => { try { return globalThis.localStorage || null; } catch { return null; } };
function read(storage) {
  try { const v = JSON.parse(storage?.getItem(KEY) || 'null'); return v && typeof v === 'object' ? { fails: v.fails | 0, until: +v.until || 0 } : { fails: 0, until: 0 }; }
  catch { return { fails: 0, until: 0 }; }
}
const write = (storage, v) => { try { storage?.setItem(KEY, JSON.stringify(v)); } catch { /* 저장 못 해도 이번 화면에서는 잠긴다 */ } };

// 남은 잠금 시간(ms). 0이면 풀려 있음
export const lockLeft = (now = Date.now(), storage = store()) => Math.max(0, read(storage).until - now);

// 틀렸을 때: { fails, locked }
export function pinFailed(now = Date.now(), storage = store()) {
  const fails = read(storage).fails + 1;
  if (fails >= MAX_FAILS) { write(storage, { fails: 0, until: now + LOCK_MS }); return { fails, locked: true }; }
  write(storage, { fails, until: 0 });
  return { fails, locked: false };
}

export const pinPassed = (storage = store()) => write(storage, { fails: 0, until: 0 });
