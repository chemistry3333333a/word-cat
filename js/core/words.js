export const STAGES = ['e5', 'e6', 'm1', 'm2', 'm3'];
export const STAGE_NAMES = { e5: '초5', e6: '초6', m1: '중1', m2: '중2', m3: '중3' };

export function wordKey(en) {
  return String(en).trim().toLowerCase();
}

function splitLine(line) {
  if (line.includes('\t')) {
    const i = line.indexOf('\t');
    return [line.slice(0, i), line.slice(i + 1)];
  }
  const dash = line.match(/^(.+?)\s+[-–]\s+(.+)$/);
  if (dash) return [dash[1], dash[2]];
  if (line.includes(',')) {
    const i = line.indexOf(',');
    return [line.slice(0, i), line.slice(i + 1)];
  }
  const sp = line.match(/^([A-Za-z][A-Za-z' -]*?)\s+([^A-Za-z\s].*)$/);
  if (sp) return [sp[1], sp[2]];
  return null;
}

const splitMeanings = s => s.split(/[,;/]/).map(x => x.trim()).filter(Boolean);

export function parsePaste(text) {
  const map = new Map();
  let skipped = 0;
  for (const raw of String(text).replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = splitLine(line);
    const en = parts ? parts[0].trim().replace(/\s+/g, ' ') : '';
    const ko = parts ? splitMeanings(parts[1]) : [];
    if (!en || !ko.length || !/[A-Za-z]/.test(en)) { skipped++; continue; }
    const key = wordKey(en);
    const prev = map.get(key);
    if (prev) { for (const m of ko) if (!prev.ko.includes(m)) prev.ko.push(m); }
    else map.set(key, { en, ko: [...new Set(ko)] });
  }
  return { words: [...map.values()], skipped };
}

export function buildBasicIndex(stages) {
  const idx = new Map();
  for (const st of STAGES) {
    for (const w of stages[st] || []) {
      const key = wordKey(w.en);
      if (!idx.has(key)) idx.set(key, { ...w, key, stage: st });
    }
  }
  return idx;
}

export function enrich(word, basicIndex) {
  const b = basicIndex.get(word.key || wordKey(word.en));
  const out = { ex: '', exKo: '', pos: '', emoji: '', stage: null, ...word, key: word.key || wordKey(word.en) };
  if (b) {
    for (const f of ['ex', 'exKo', 'pos', 'emoji']) if (!out[f]) out[f] = b[f] || '';
    if (!out.ko || !out.ko.length) out.ko = b.ko;
  }
  if (!out.pos) out.pos = 'other';
  return out;
}

export function lookupWord(state, key, basicIndex) {
  const c = state.customWords[key];
  if (c) return enrich(c, basicIndex);
  const b = basicIndex.get(key);
  return b ? { ...b } : null;
}

export function listWords(state, listId, basicIndex) {
  if (listId === 'basic') {
    const from = Math.max(0, STAGES.indexOf(state.settings.basicStartStage));
    const allowed = new Set(STAGES.slice(from));
    return [...basicIndex.values()].filter(w => allowed.has(w.stage));
  }
  const list = state.lists[listId];
  if (!list) return [];
  return (list.keys || []).map(k => lookupWord(state, k, basicIndex)).filter(Boolean);
}

export function addWordsToList(state, listId, parsed, basicIndex) {
  const list = state.lists[listId];
  if (!list) throw new Error('no list ' + listId);
  list.keys = list.keys || [];
  let added = 0, merged = 0;
  for (const p of parsed) {
    const key = wordKey(p.en);
    const existing = state.customWords[key];
    if (existing) { for (const m of p.ko) if (!existing.ko.includes(m)) existing.ko.push(m); }
    else state.customWords[key] = { key, en: p.en.trim(), ko: [...p.ko], ex: '', exKo: '', pos: '', emoji: '' };
    if (list.keys.includes(key)) merged++;
    else { list.keys.push(key); added++; }
  }
  return { added, merged };
}

// 부모님 단어장에서 단어 고치기. 철자가 바뀌면 키도 바뀐다
//   같은 철자의 단어가 이미 있으면 뜻을 합치고, 다른 단어장이 옛 단어를 쓰지 않으면 학습 기록을 새 키로 옮긴다
export function editWord(state, listId, oldKey, { en, ko, ex, exKo }, basicIndex = new Map()) {
  const list = state.lists[listId];
  const text = String(en || '').trim().replace(/\s+/g, ' ');
  const meanings = [...new Set((ko || []).map(x => x.trim()).filter(Boolean))];
  if (!list || !(list.keys || []).includes(oldKey)) return { ok: false, reason: '단어를 찾을 수 없어요' };
  if (!/[A-Za-z]/.test(text) || !meanings.length) return { ok: false, reason: '영어와 뜻을 모두 입력해 주세요' };
  const old = lookupWord(state, oldKey, basicIndex) || { ex: '', exKo: '', pos: '', emoji: '' };
  const key = wordKey(text);
  const patch = w => { if (ex !== undefined) w.ex = String(ex).trim(); if (exKo !== undefined) w.exKo = String(exKo).trim(); return w; };
  if (key === oldKey) {
    state.customWords[key] = patch({ ...old, ...state.customWords[key], key, en: text, ko: meanings });
    return { ok: true, key, merged: false };
  }
  const other = state.customWords[key];
  if (other) { for (const m of meanings) if (!other.ko.includes(m)) other.ko.push(m); patch(other); }
  else state.customWords[key] = patch({ key, en: text, ko: meanings, ex: old.ex || '', exKo: old.exKo || '', pos: old.pos || '', emoji: old.emoji || '' });
  const merged = list.keys.includes(key);
  list.keys = merged ? list.keys.filter(k => k !== oldKey) : list.keys.map(k => (k === oldKey ? key : k));
  // 기본 단어장 단어는 기본 단어장에서 계속 쓰이므로 기록을 옮기지 않는다
  const stillUsed = basicIndex.has(oldKey) || Object.values(state.lists).some(l => (l.keys || []).includes(oldKey));
  if (!stillUsed) {
    if (state.progress[oldKey] && !state.progress[key]) state.progress[key] = state.progress[oldKey];
    delete state.progress[oldKey];
    delete state.customWords[oldKey];
  }
  return { ok: true, key, merged };
}

export function allStudiedWords(state, basicIndex) {
  return Object.entries(state.progress)
    .filter(([, p]) => p.status && p.status !== 'new')
    .map(([k]) => lookupWord(state, k, basicIndex))
    .filter(Boolean);
}
