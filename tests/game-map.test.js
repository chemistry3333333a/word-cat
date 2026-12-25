import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGameMap, levelReady, buildLevelRound, finishLevel, skipLevel, openLevelChest, needStars, isKingZone, tierOf, kingNo } from '../js/core/game-map.js';
import { createState, migrate } from '../js/core/store.js';
import { buildBasicIndex } from '../js/core/words.js';
import { GAMES } from '../js/core/games.js';
import { seededRng } from '../js/core/choices.js';

const T = '2026-12-20';
const name = i => 'x' + String.fromCharCode(97 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26));
const W = en => ({ en, ko: [en + '뜻'], ex: `I see the ${en} now.`, exKo: en + ' 해석', pos: 'noun', emoji: '🍎' });
const keys = Array.from({ length: 60 }, (_, i) => name(i));
const idx = buildBasicIndex({ e5: keys.map(W) });
const make = (learned = 20) => {
  const s = createState(T); s.profile.character = 'cat';
  keys.slice(0, learned).forEach(k => (s.progress[k] = { status: 'learning', right: 0, wrong: 0, confused: 0, lastSeen: T, lastWrongOn: null, learnedOn: T, skipped: false }));
  return s;
};
const clearZone = (s, z) => buildGameMap(s).zones[z].levels.forEach(l => finishLevel(s, z, l.key, { stars: 3, win: true }));

test('every zone has 12 levels: cards first, one special case, the boss last, and no kind twice in a row', () => {
  const s = make(); for (let z = 0; z < 30; z++) clearZone(s, z);
  const { zones } = buildGameMap(s), seen = new Set();
  for (const z of zones) {
    const ids = z.levels.map(l => l.key);
    assert.equal(ids.length, 12); assert.equal(new Set(ids).size, 12, ids.join());
    assert.equal(ids[0], 'E'); assert.equal(ids.at(-1), 'I');
    assert.equal(z.levels.filter(l => l.special).length, 1);
    assert.ok(['DT', 'DL'].includes(z.levels[6].key) && z.levels[6].special);
    assert.equal(z.slots.filter(x => x.type === 'chest').length, 2);
    assert.ok(z.theme.keys.every(k => ids.includes(k)), z.theme.name);
    for (let i = 1; i < ids.length; i++) assert.notEqual(GAMES[ids[i]].group, GAMES[ids[i - 1]].group, ids.join());
    ids.forEach(k => seen.add(k));
  }
  const cases = zones.map(z => z.levels[6].key);
  assert.equal(cases[0], 'DT');
  assert.ok(cases.filter(k => k === 'DL').length >= 8, cases.join());
  assert.deepEqual(zones.slice(0, 8).map(z => z.theme.name), ['첫걸음', '듣기', '스피드', '철자', '문장', '말하기', '퀴즈', '듣기']);
  const grammar = id => GAMES[id].group === 'gboss' || /^(X|Y|[QB][WPTCGJ])$/.test(id);
  const listOnly = ['Z', 'RS', 'RL', 'RP']; // 훑기·식당·역할극은 지도에 없고 게임 목록에서 한다
  assert.deepEqual([...seen].sort(), Object.keys(GAMES).filter(id => !listOnly.includes(id) && !grammar(id)).sort());
  // 어떤 게임도 오래 사라지지 않고, 같은 주제가 돌아와도 구성이 다르다
  for (let z = 0; z + 4 <= zones.length; z++) assert.equal(new Set(zones.slice(z, z + 4).flatMap(x => x.levels.filter(l => !l.special).map(l => l.key))).size, 23, String(z));
  assert.notDeepEqual(zones[1].levels.map(l => l.key), zones[7].levels.map(l => l.key));
});
test('records from the old 23-level map keep finished zones and a fair share of the one in progress', () => {
  const s = make(), old = ['E', 'A', 'B', 'C', 'O', 'H', 'D', 'T', 'R', 'K', 'L', 'J', 'F', 'U', 'P', 'N', 'G', 'V', 'M', 'Q', 'S', 'W'];
  const g = (s.stats.gameMap = { '0:I': { stars: 3 }, '0:chest1': { stars: 0 }, '1:chest1': { stars: 0 } });
  old.forEach(k => { g['0:' + k] = { stars: 2 }; });
  old.slice(0, 11).forEach(k => { g['1:' + k] = { stars: 3 }; });
  const before = JSON.parse(JSON.stringify(g));
  const m = buildGameMap(s);
  assert.deepEqual([m.zone, m.zones[0].done, m.zones[0].cleared], [1, 12, true]);
  assert.ok(m.zones[1].done >= 6, String(m.zones[1].done));
  for (const k of Object.keys(before)) assert.deepEqual(s.stats.gameMap[k], before[k]);
  const after = JSON.stringify(s.stats.gameMap);
  buildGameMap(migrate(JSON.parse(JSON.stringify(s))));
  assert.equal(JSON.stringify(s.stats.gameMap), after);
  // 보스만 남겨 둔 아이는 바로 보스
  const last = make(); last.stats.gameMap = Object.fromEntries(old.map(k => ['0:' + k, { stars: 1 }]));
  assert.equal(buildGameMap(last).current.key, 'I');
});
test('a zone where the reading case is already solved keeps it', () => {
  const s = make(); clearZone(s, 0);
  const z = [1, 3, 5, 7, 9].find(i => { for (let k = 0; k < i; k++) clearZone(s, k); return buildGameMap(s).zones[i].levels[6].key === 'DL'; });
  finishLevel(s, z, 'DT', { stars: 3 });
  assert.deepEqual([buildGameMap(s).zones[z].levels[6].key, buildGameMap(s).zones[z].levels[6].status], ['DT', 'done']);
});
test('a fresh map has one current level and shows the next zone locked', () => {
  const m = buildGameMap(make());
  assert.equal(m.zones.length, 2);
  assert.deepEqual([m.zone, m.current.key, m.cleared], [0, 'E', 0]);
  assert.deepEqual(m.zones[0].levels.slice(0, 2).map(l => l.status), ['cur', 'lock']);
  assert.ok(m.zones[1].slots.every(l => l.status === 'lock'));
});
test('passing a level opens the next; beating the boss opens a new zone without end', () => {
  const s = make();
  assert.deepEqual(finishLevel(s, 0, 'E', { stars: 1 }), { cleared: true, first: true, zoneUp: false });
  let m = buildGameMap(s);
  assert.equal(m.current, m.zones[0].levels[1]);
  for (let z = 0; z < 7; z++) clearZone(s, z);
  m = buildGameMap(s);
  assert.deepEqual([m.zone, m.current.key, m.zones.length, m.cleared], [7, 'E', 9, 7 * 12]);
});
test('later zones need two stars, and the boss has to be beaten', () => {
  const s = make();
  assert.deepEqual([0, 1, 5].map(needStars), [1, 2, 2]);
  assert.equal(finishLevel(s, 1, 'A', { stars: 1 }).cleared, false);
  assert.equal(finishLevel(s, 0, 'I', { stars: 3, win: false }).cleared, false);
  assert.deepEqual(finishLevel(s, 0, 'I', { stars: 1, win: true }), { cleared: true, first: true, zoneUp: true });
  assert.deepEqual(finishLevel(s, 0, 'I', { stars: 3, win: true }), { cleared: true, first: false, zoneUp: false });
});
test('replaying keeps the best stars even when the pass mark is missed', () => {
  const s = make();
  finishLevel(s, 0, 'A', { stars: 3 }); finishLevel(s, 0, 'A', { stars: 1 });
  assert.equal(s.stats.gameMap['0:A'].stars, 3);
});
test('a level that cannot be played here can be skipped, a playable one cannot', () => {
  const s = make(), quiet = { hasVoice: false };
  assert.deepEqual(levelReady('O', s, idx, T, quiet), { ok: false, reason: '이 기기엔 영어 음성이 없어', skip: true });
  assert.equal(skipLevel(s, 0, 'O', levelReady('O', s, idx, T, quiet)), true);
  assert.equal(skipLevel(s, 0, 'A', levelReady('A', s, idx, T)), false);
  assert.deepEqual(s.stats.gameMap, { '0:O': { stars: 0 } });
});
test('speaking levels can always be skipped, for places where talking is hard', () => {
  const s = make();
  assert.deepEqual(levelReady('V', s, idx, T), { ok: true, skip: true });
  assert.deepEqual(levelReady('V', s, idx, T, { hasMic: false }), { ok: false, reason: '이 브라우저에선 말하기를 할 수 없어', skip: true });
  assert.equal(skipLevel(s, 0, 'V', levelReady('V', s, idx, T)), true);
});
test('too few learned words asks for learning instead of skipping', () => {
  const r = levelReady('A', make(2), idx, T);
  assert.deepEqual([r.ok, !!r.skip, r.learn], [false, false, true]);
  assert.equal(levelReady('I', make(2), idx, T).ok, false);
});
test('card levels review learned words once every word has been learned', () => {
  const s = make(60);
  assert.equal(levelReady('E', s, idx, T).ok, true);
  assert.equal(buildLevelRound('E', 0, s, idx, T, seededRng(1)).words.length, 8);
  assert.ok(buildLevelRound('E', 0, make(20), idx, T, seededRng(1)).words.every(w => keys.indexOf(w.key) >= 20));
});
test('rounds grow with the zone, but timed and board games keep their size', () => {
  const s = make(40), n = (g, z) => buildLevelRound(g, z, s, idx, T, seededRng(1)).words.length;
  assert.deepEqual([0, 1, 2, 9].map(z => n('A', z)), [8, 10, 12, 12]);
  assert.deepEqual(['B', 'M', 'I'].map(g => n(g, 3)), [6, 4, 12]);
});
test('chests open after the level before them, pay once and never block', () => {
  const s = make(), chest = () => buildGameMap(s).zones[0].slots.find(x => x.type === 'chest');
  assert.equal(chest().status, 'lock'); assert.equal(openLevelChest(s, 0, chest()), null);
  const at = buildGameMap(s).zones[0].slots.indexOf(chest());
  buildGameMap(s).zones[0].levels.slice(0, at).forEach(l => finishLevel(s, 0, l.key, { stars: 1 }));
  assert.equal(chest().status, 'open');
  assert.equal(buildGameMap(s).current.status, 'cur');
  assert.ok(openLevelChest(s, 0, chest())); assert.equal(chest().status, 'done');
  assert.equal(openLevelChest(s, 0, chest()), null);
});
test('old saves get an empty game map and records survive a backup', () => {
  const old = make(); delete old.stats.gameMap;
  assert.equal(buildGameMap(old).current.key, 'E');
  assert.deepEqual(migrate(old).stats.gameMap, {});
  const s = make(); finishLevel(s, 0, 'E', { stars: 2 });
  assert.deepEqual(migrate(JSON.parse(JSON.stringify(s))).stats.gameMap, { '0:E': { stars: 2 } });
});
test('a king boss waits at the end of every tenth stage', () => {
  const s = make(40); for (let z = 0; z < 20; z++) clearZone(s, z);
  const kings = buildGameMap(s).zones.filter(z => z.levels.some(l => l.king)).map(z => z.index);
  assert.deepEqual(kings, [9, 19]); assert.deepEqual(kings.map(kingNo), [1, 2]);
  assert.ok(kings.every(isKingZone));
  const r = buildLevelRound('I', 9, s, idx, T, seededRng(1)), normal = buildLevelRound('I', 8, s, idx, T, seededRng(1));
  assert.deepEqual([r.king, r.words.length, r.timeLimit, normal.king, normal.words.length, normal.timeLimit], [true, 16, 120, false, 12, 80]);
});
test('stages get harder every five stages, up to a limit', () => {
  const s = make(40), of = z => { const r = buildLevelRound('A', z, s, idx, T, seededRng(1)); return [tierOf(z), r.extraChoices, r.extraLetters, r.words.length, buildLevelRound('I', z, s, idx, T, seededRng(1)).timeLimit]; };
  assert.deepEqual([0, 4, 5, 10, 15, 60].map(of), [[0, 0, 0, 8, 90], [0, 0, 0, 12, 90], [1, 1, 1, 12, 80], [2, 1, 2, 14, 70], [3, 2, 3, 14, 60], [3, 2, 3, 14, 60]]);
});
