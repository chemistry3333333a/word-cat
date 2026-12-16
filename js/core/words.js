export const STAGES = ['e5', 'e6', 'm1', 'm2'];
export const STAGE_NAMES = { e5: '초5', e6: '초6', m1: '중1', m2: '중2' };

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

export function allStudiedWords(state, basicIndex) {
  return Object.entries(state.progress)
    .filter(([, p]) => p.status && p.status !== 'new')
    .map(([k]) => lookupWord(state, k, basicIndex))
    .filter(Boolean);
}
