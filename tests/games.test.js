import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, GROUPS, eligibleWords, gameAvailability, buildRound, pickGame, quickStartGame, recordApart } from '../js/core/games.js';
import { createState } from '../js/core/store.js';
import { buildBasicIndex } from '../js/core/words.js';
import { getProgress, ensureDay } from '../js/core/progress.js';
import { seededRng } from '../js/core/choices.js';

const T = '2026-12-16', SAT = '2026-12-19';
const W = (en, i) => ({ en, ko: [en + '뜻'], ex: `I see the ${en} now.`, exKo: '해석', pos: ['noun', 'verb', 'adj', 'adv'][i % 4], emoji: i % 2 ? '🍎' : '', stage: 'e5' });
const ens = Array.from({ length: 40 }, (_, i) => 'word' + String.fromCharCode(97 + (i % 26)) + (i >= 26 ? 'x' : ''));
const idx = buildBasicIndex({ e5: ens.map(W) });
const learned = (s, keys) => keys.forEach(k => (s.progress[k] = { ...getProgress(s, k), status: 'learning', lastSeen: T }));

test('GAMES has 50 with spec groups', () => {
  assert.equal(Object.keys(GAMES).length, 50);
  assert.deepEqual(['XB', 'WB', 'PB'].map(i => [GAMES[i].group, GAMES[i].apart]), [['gboss', true], ['gboss', true], ['gboss', true]]);
  assert.deepEqual(['X', 'QW', 'QP', 'Y', 'BW', 'BP'].map(i => [GAMES[i].group, GAMES[i].apart]), [['quiz', true], ['quiz', true], ['quiz', true], ['build', true], ['build', true], ['build', true]]);
  assert.deepEqual(['R', 'S'].map(i => GAMES[i].group), ['build', 'build']);
  assert.deepEqual(['O', 'P', 'Q'].map(i => GAMES[i].group), ['listen', 'listen', 'listen']);
  assert.equal(GAMES.O.group, 'listen');
  assert.deepEqual(['E', 'K', 'Z'].map(i => GAMES[i].group), ['learn', 'learn', 'learn']);
  assert.deepEqual(['A', 'H', 'L', 'N'].map(i => GAMES[i].group), Array(4).fill('quiz'));
  assert.deepEqual(['B', 'D', 'J', 'G'].map(i => GAMES[i].group), Array(4).fill('speed'));
  assert.deepEqual(['C', 'F', 'M'].map(i => GAMES[i].group), Array(3).fill('spell'));
  assert.equal(GAMES.I.group, 'event');
  assert.deepEqual(GROUPS.map(g => g.id), ['learn', 'quiz', 'speed', 'spell', 'listen', 'build', 'speak', 'read']);
  assert.deepEqual([GAMES.DT.group, GAMES.DT.apart], ['read', true]);
  assert.deepEqual([GAMES.DL.group, GAMES.DL.apart, GAMES.DL.voice], ['listen', true, true]);
  assert.deepEqual([GAMES.RS.group, GAMES.RS.apart, GAMES.RL.group, GAMES.RL.apart, GAMES.RL.voice], ['read', true, 'listen', true, true]);
  assert.deepEqual(['T', 'U', 'V', 'W', 'RP'].map(i => GAMES[i].group), Array(5).fill('speak'));
});
test('eligibleWords filters by needs', () => {
  const ws = [...idx.values()].slice(0, 4);
  assert.equal(eligibleWords('L', ws).length, 2);
  assert.equal(eligibleWords('A', ws).length, 4);
  assert.equal(eligibleWords('H', [{ ...ws[0], ex: 'no match here' }]).length, 0);
});
test('fresh state: only learn available, with reasons', () => {
  const av = gameAvailability(createState(T), idx, T);
  assert.equal(av.E.ok, true); assert.equal(av.K.ok, true);
  assert.equal(av.A.ok, false); assert.equal(av.A.reason, '아직 배운 단어가 부족해');
  assert.equal(av.I.ok, false); assert.equal(av.I.reason, '주말에 열려');
});
test('tiny custom list: quiz disabled with reason, no throw', () => {
  const s = createState(T);
  s.customWords = { aa: { key: 'aa', en: 'aa', ko: ['1'] }, bb: { key: 'bb', en: 'bb', ko: ['2'] }, cc: { key: 'cc', en: 'cc', ko: ['3'] } };
  s.lists.t = { id: 't', name: 't', skipLearn: false, keys: ['aa', 'bb', 'cc'] }; s.settings.activeListId = 't'; s.settings.reviewScope = 'list';
  learned(s, ['aa', 'bb', 'cc']);
  const av = gameAvailability(s, idx, T);
  assert.equal(av.A.ok, false); assert.equal(av.E.ok, false);
});
test('list without examples disables H with reason', () => {
  const s = createState(T);
  s.customWords = Object.fromEntries(['aa', 'bb', 'cc', 'dd', 'ee'].map(k => [k, { key: k, en: k, ko: [k] }]));
  s.lists.t = { id: 't', name: 't', skipLearn: true, keys: Object.keys(s.customWords) }; s.settings.activeListId = 't'; s.settings.reviewScope = 'list';
  const av = gameAvailability(s, idx, T);
  assert.equal(av.A.ok, true); assert.equal(av.H.ok, false); assert.equal(av.H.reason, '이 단어장엔 예문이 없어');
});
test('newCap used up → learn stays open as bonus, only when chosen directly', () => {
  const s = createState(T); ensureDay(s, T).newKeys = Array(20).fill('x');
  const av = gameAvailability(s, idx, T);
  assert.deepEqual(av.E, { ok: true, bonus: true });
  assert.equal(pickGame({ mode: 'group', group: 'learn' }, av, seededRng(1)), null);
  assert.equal(buildRound('E', s, idx, T, seededRng(1)).words.length, 8);
});
test('no new words left at all → learn disabled', () => {
  const s = createState(T); learned(s, ens); ensureDay(s, T).newKeys = Array(20).fill('x');
  assert.equal(gameAvailability(s, idx, T).E.ok, false);
});
test('buildRound learn gives 8 new words', () => {
  const r = buildRound('E', createState(T), idx, T, seededRng(1));
  assert.equal(r.words.length, 8); assert.equal(r.gameId, 'E'); assert.ok(r.pool.length >= 30); assert.equal(r.today, T);
});
test('buildRound B gives 6, M gives up to 4 short words', () => {
  const s = createState(T); learned(s, ens.slice(0, 20));
  assert.equal(buildRound('B', s, idx, T, seededRng(2)).words.length, 6);
  assert.equal(buildRound('D', s, idx, T, seededRng(2)).timeLimit, 60);
  assert.ok(buildRound('M', s, idx, T, seededRng(2)).words.length <= 4);
});
test('boss: weekend with weekly wrong words', () => {
  const s = createState(SAT); learned(s, ens.slice(0, 10));
  for (const k of ens.slice(0, 5)) s.progress[k].lastWrongOn = '2026-12-17';
  s.progress[ens[6]].lastWrongOn = '2026-12-10'; // 지난주
  assert.equal(gameAvailability(s, idx, SAT).I.ok, true);
  assert.equal(buildRound('I', s, idx, SAT, seededRng(3)).words.length, 5);
  s.stats.bossWins = ['2026-12-14'];
  assert.equal(gameAvailability(s, idx, SAT).I.reason, '이번 주 보스 처치 완료!');
});
test('pickGame group stays in group', () => {
  const s = createState(T); learned(s, ens.slice(0, 20));
  const av = gameAvailability(s, idx, T);
  for (let i = 0; i < 20; i++) assert.equal(GAMES[pickGame({ mode: 'group', group: 'speed' }, av, seededRng(i))].group, 'speed');
  for (let i = 0; i < 20; i++) assert.notEqual(pickGame({ mode: 'random' }, av, seededRng(i)), 'I');
});
test('pickGame returns null when nothing available', () => {
  const av = Object.fromEntries(Object.keys(GAMES).map(k => [k, { ok: false }]));
  assert.equal(pickGame({ mode: 'random' }, av, seededRng(1)), null);
});
test('quickStart prefers learn when new words left', () => {
  const s = createState(T); learned(s, ens.slice(0, 20));
  assert.equal(GAMES[quickStartGame(s, idx, T, seededRng(1))].group, 'learn');
  ensureDay(s, T).newKeys = Array(20).fill('x');
  assert.ok(['quiz', 'speed', 'spell', 'listen', 'build'].includes(GAMES[quickStartGame(s, idx, T, seededRng(1))].group));
});
test('quickStart takes turns: after a learn round comes a game with the words just learned', () => {
  const s = createState(T); learned(s, ens.slice(0, 20));
  const day = ensureDay(s, T);
  day.lastGame = 'E';
  for (let i = 0; i < 10; i++) assert.notEqual(GAMES[quickStartGame(s, idx, T, seededRng(i))].group, 'learn');
  day.lastGame = 'A';
  assert.equal(GAMES[quickStartGame(s, idx, T, seededRng(1))].group, 'learn');
  // 방금 배운 단어(오늘 newKeys, 아직 못 맞힘)가 맨 앞에
  const fresh = ens.slice(12, 16);
  day.newKeys = [...fresh]; day.reviewKeys = [fresh[3]];
  const r = buildRound('A', s, idx, T, seededRng(2), { freshFirst: true });
  assert.deepEqual(new Set(r.words.slice(0, 3).map(w => w.key)), new Set(fresh.slice(0, 3)));
  const plain = buildRound('A', s, idx, T, seededRng(2));
  assert.notDeepEqual(new Set(plain.words.slice(0, 3).map(w => w.key)), new Set(fresh.slice(0, 3)));
});

test('listen O: needs sentences and an English voice', () => {
  const s = createState(T); learned(s, ens.slice(0, 10));
  assert.equal(gameAvailability(s, idx, T).O.ok, true);
  assert.deepEqual(gameAvailability(s, idx, T, { hasVoice: false }).O, { ok: false, reason: '이 기기엔 영어 음성이 없어' });
  const r = buildRound('O', s, idx, T, seededRng(1));
  assert.equal(r.words.length, 6);
  assert.ok(r.words.every(w => w.ex && w.exKo));
  assert.notEqual(pickGame({ mode: 'group', group: 'listen' }, gameAvailability(s, idx, T, { hasVoice: false }), seededRng(1)), 'O');
});
test('listen O: words without example sentences are not eligible', () => {
  assert.equal(eligibleWords('O', [{ ...[...idx.values()][0], exKo: '' }]).length, 0);
});

test('listen P/Q: eligible words and voice gate', () => {
  const s = createState(T); learned(s, ens.slice(0, 10));
  const av = gameAvailability(s, idx, T);
  assert.equal(av.P.ok, true); assert.equal(av.Q.ok, true);
  assert.equal(gameAvailability(s, idx, T, { hasVoice: false }).Q.ok, false);
  const w = [...idx.values()][0];
  assert.equal(eligibleWords('Q', [{ ...w, ex: 'Hi.' }]).length, 0);
  assert.equal(eligibleWords('Q', [{ ...w, ex: 'one two three four five six seven eight nine ten.' }]).length, 0);
  assert.equal(eligibleWords('P', [{ ...w, ex: 'No headword here.' }]).length, 0);
  assert.equal(buildRound('Q', s, idx, T, seededRng(1)).words.length, 6);
});

test('speak T/U/V: need speech recognition, never come up at random', () => {
  const s = createState(T); learned(s, ens.slice(0, 20)); ensureDay(s, T).newKeys = Array(20).fill('x');
  const av = gameAvailability(s, idx, T);
  assert.deepEqual(['T', 'U', 'V'].map(i => av[i].ok), [true, true, true]);
  const noMic = gameAvailability(s, idx, T, { hasMic: false });
  assert.deepEqual(['T', 'U', 'V', 'O'].map(i => noMic[i].ok), [false, false, false, true]);
  const noVoice = gameAvailability(s, idx, T, { hasVoice: false });
  assert.deepEqual(['T', 'U', 'V'].map(i => noVoice[i].ok), [false, true, true]);
  for (let i = 0; i < 60; i++) {
    assert.notEqual(GAMES[pickGame({ mode: 'random' }, av, seededRng(i))].group, 'speak');
    assert.notEqual(GAMES[quickStartGame(s, idx, T, seededRng(i))].group, 'speak');
    assert.equal(GAMES[pickGame({ mode: 'group', group: 'speak' }, av, seededRng(i))].group, 'speak');
  }
});

test('situation talk W: needs only a mic and brings its own sentences', () => {
  const s = createState(T);
  assert.equal(gameAvailability(s, idx, T).W.ok, true);
  assert.equal(gameAvailability(s, idx, T, { hasMic: false }).W.ok, false);
  const r = buildRound('W', s, idx, T, seededRng(1));
  assert.equal(r.words.length, 6);
  assert.ok(r.words.every(w => w.key.startsWith('talk:')));
});

test('build R/S: work without a voice; R uses short sentences only', () => {
  const s = createState(T); learned(s, ens.slice(0, 10));
  const av = gameAvailability(s, idx, T, { hasVoice: false });
  assert.equal(av.R.ok, true); assert.equal(av.S.ok, true);
  const w = [...idx.values()][0];
  assert.equal(eligibleWords('R', [{ ...w, ex: 'one two three four five six seven.' }]).length, 0);
  assert.equal(eligibleWords('R', [{ ...w, ex: 'I see the cat.' }]).length, 1);
  assert.equal(eligibleWords('S', [{ ...w, ex: 'one two three four five six seven.' }]).length, 1);
});

import { gameIconSvg } from '../js/ui/map-art.js';
test('every game has its own icon', () => { for (const id of Object.keys(GAMES)) assert.ok(!gameIconSvg(id).includes('undefined'), id); });

test('recordApart: the day reaches the scenes and changes nothing for the other games', () => {
  for (const id of Object.keys(GAMES).filter(k => GAMES[k].apart)) {
    const run = day => { const s = createState(T); recordApart(s, id, buildRound(id, s, idx, T, seededRng(1)).words.map((w, i) => ({ key: w.key, correct: i > 0, kind: 'answer' })), day); return s.stats; };
    const plain = run(), dated = run(T);
    if (id === 'RP') assert.equal(Object.values(dated.scenes).filter(r => r.due === '2026-12-17').length, 1);
    else assert.deepEqual(dated, plain, id);
  }
});

test('오늘 복습: O/X는 나오지 않고, 떠올려 볼 단어가 모이면 철자 게임이 그 단어부터 낸다', async () => {
  const { reviewGame, buildRound: build } = await import('../js/core/games.js');
  const { GUESS_GAMES, RECALL_GAMES } = await import('../js/core/progress.js');
  const { createState } = await import('../js/core/store.js');
  const { buildBasicIndex } = await import('../js/core/words.js');
  const day = '2026-12-16', keys = Array.from({ length: 20 }, (_, i) => 'v' + String(i).padStart(2, '0'));
  const index = buildBasicIndex({ e5: keys.map(en => ({ en, ko: [en + '뜻'], ex: `I like ${en}.`, exKo: '해석', pos: 'noun', emoji: '🍎', stage: 'e5' })) });
  const s = createState(day);
  for (const k of keys) s.progress[k] = { status: 'learning', right: 2, wrong: 0, confused: 0, lastSeen: '2026-12-01', due: day, box: 0 };
  const picks = () => new Set(Array.from({ length: 60 }, (_, i) => reviewGame(s, index, day, () => i / 60)));
  assert.ok(picks().size > 4);
  for (const id of GUESS_GAMES) assert.ok(!picks().has(id), id);
  const ripe = keys.slice(10, 15);
  for (const k of ripe) s.progress[k].box = 2;
  for (const id of picks()) assert.ok(RECALL_GAMES.includes(id), id);
  assert.deepEqual(build('C', s, index, day).words.slice(0, 5).map(w => w.key).sort(), ripe);
  s.days[day] = { lastGame: 'C' }; // 철자만 이어지지 않게
  assert.ok([...picks()].some(id => !RECALL_GAMES.includes(id)));
});
