// 단어 지도: 공부 중인 단어장을 10단어 = 1칸, 10칸 = 1구역으로 나눈다
import { listWords, STAGE_NAMES } from './words.js';
import { GAMES, eligibleWords } from './games.js';
import { shuffle, POOL_SIZE } from './choices.js';
import { buildStops, zoneSlots } from './map-stops.js';

export const NODE_WORDS = 10;
export const ZONE_NODES = 10;

const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
const isNew = (state, key) => (state.progress[key]?.status || 'new') === 'new';
// 한 번 익힌 단어는 나중에 틀려도 별이 줄지 않게 누적값으로 본다
const mastered = p => !!p && (p.skipped || p.right >= 3);

function starsOf(words, state) {
  const ratio = words.filter(w => mastered(state.progress[w.key])).length / words.length;
  return ratio >= 0.9 ? 3 : ratio >= 0.5 ? 2 : 1;
}

export function buildMap(state, basicIndex) {
  const listId = state.settings.activeListId;
  const words = listWords(state, listId, basicIndex);
  const sections = [];
  if (listId === 'basic') {
    for (const w of words) {
      let sec = sections.at(-1);
      if (!sec || sec.stage !== w.stage) sections.push(sec = { stage: w.stage, title: STAGE_NAMES[w.stage], words: [] });
      sec.words.push(w);
    }
  } else if (words.length) sections.push({ title: state.lists[listId].name, words });

  const nodes = [], zones = [];
  let current = -1;
  for (const sec of sections) {
    const groups = chunk(sec.words, NODE_WORDS);
    const secNodes = groups.map((ws, i) => {
      const learned = ws.filter(w => !isNew(state, w.key)).length;
      const done = learned === ws.length;
      const id = nodes.length;
      if (!done && current < 0) current = id;
      const node = {
        id, no: i + 1, words: ws, total: ws.length, learned,
        mastered: ws.filter(w => mastered(state.progress[w.key])).length,
        status: done ? 'done' : id === current ? 'cur' : 'lock', stars: done ? starsOf(ws, state) : 0,
      };
      nodes.push(node);
      return node;
    });
    chunk(secNodes, ZONE_NODES).forEach((ns, i, all) => {
      const stops = buildStops(state, ns, { keyBase: sec.stage ? `${listId}:${sec.stage}` : listId, zoneIndex: i, isLast: i === all.length - 1 });
      zones.push({
        section: sec.title, index: i, no: zones.length, nodes: ns, stops, slots: zoneSlots(ns, stops), done: ns.filter(n => n.status === 'done').length,
        cleared: stops.some(s => s.type === 'boss' && s.status === 'done'),
      });
    });
  }
  return { zones, nodes, current };
}

const REVIEW_GROUPS = ['quiz', 'speed', 'spell', 'listen', 'build'];

// mode: learn(암기 카드) | skip(아는 단어 넘기기) | review(그 칸 단어로 아무 게임)
export function pickNodeGame(node, state, mode, { hasVoice = true, rng = Math.random } = {}) {
  if (!node || node.status === 'lock') return null;
  if (mode !== 'review') return node.status === 'done' ? null : mode === 'skip' ? 'Z' : 'E';
  const studied = node.words.filter(w => !isNew(state, w.key));
  if (!studied.length) return null;
  const ids = Object.values(GAMES)
    .filter(g => REVIEW_GROUPS.includes(g.group) && !g.apart && (hasVoice || !g.voice) && eligibleWords(g.id, studied).length >= g.minWords)
    .map(g => g.id);
  return ids.length ? ids[Math.floor(rng() * ids.length)] : 'E';
}

export function buildNodeRound(gameId, node, state, basicIndex, today, rng = Math.random) {
  const game = GAMES[gameId];
  const fresh = node.words.filter(w => isNew(state, w.key));
  let words;
  if (game.group === 'learn') words = fresh.length ? fresh : node.words;
  else words = shuffle(eligibleWords(gameId, node.words.filter(w => !isNew(state, w.key))), rng).slice(0, game.roundSize);
  const pool = shuffle([...basicIndex.values()], rng).slice(0, POOL_SIZE).concat(words);
  return { gameId, words, pool, timeLimit: game.timeLimit, today };
}
