// 날짜 키는 기기 현지 시간 기준 'YYYY-MM-DD'
const pad = n => String(n).padStart(2, '0');

export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // 정오: DST 경계 안전
}

export function addDays(key, n) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return todayKey(d);
}

export function dayOfWeek(key) {
  return parseKey(key).getDay();
}

export function isWeekend(key) {
  const w = dayOfWeek(key);
  return w === 0 || w === 6;
}

export function weekKey(key) {
  const w = dayOfWeek(key);
  return addDays(key, -((w + 6) % 7));
}

export function daysBetween(a, b) {
  return Math.round((parseKey(b) - parseKey(a)) / 86400000);
}
