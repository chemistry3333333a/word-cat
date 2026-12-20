import { app } from '../../../app.js';
import { h } from '../../dom.js';
import { header } from './common.js';
import { dailySeries, accuracySeries, topWrongWords, gamePlayCounts, knownCount } from '../../../core/stats.js';
import { currentStreak } from '../../../core/goals.js';
import { levelFromXp } from '../../../core/rewards.js';
import { GAMES } from '../../../core/games.js';
import { VERB_GAMES } from '../../../core/verb-map.js';
import { weakGrammar } from '../../../core/grammar-sets.js';
import { grammarSummary } from '../grammar.js';
import { speak, hasEnglishVoice } from '../../tts.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  kids.forEach(k => e.append(k));
  return e;
};
const md = date => `${Number(date.slice(5, 7))}/${Number(date.slice(8))}`;

function barChart(series) {
  const W = 320, H = 150, pad = 18, bw = (W - pad * 2) / series.length;
  const max = Math.max(5, ...series.map(d => d.newCount + d.reviewCount));
  const root = svg('svg', { viewBox: `0 0 ${W} ${H + 30}`, role: 'img', 'aria-label': '최근 14일 학습량' });
  series.forEach((d, i) => {
    const x = pad + i * bw + 2, w = bw - 4;
    const hn = (d.newCount / max) * H, hr = (d.reviewCount / max) * H;
    root.append(svg('rect', { x, y: H - hr, width: w, height: hr, rx: 2, fill: '#1cb0f6' }));
    root.append(svg('rect', { x, y: H - hr - hn, width: w, height: hn, rx: 2, fill: '#58cc02' }));
    if (d.goalMet) root.append(svg('text', { x: x + w / 2, y: H - hr - hn - 3, 'text-anchor': 'middle', 'font-size': 10 }, '✓'));
    if (i % 2 === series.length % 2 || i === series.length - 1) root.append(svg('text', { x: x + w / 2, y: H + 14, 'text-anchor': 'middle', 'font-size': 9, fill: '#8a8577' }, md(d.date)));
  });
  root.append(svg('line', { x1: pad, x2: W - pad, y1: H, y2: H, stroke: '#e8e4d8' }));
  return root;
}

function lineChart(series) {
  const W = 320, H = 110, pad = 18;
  const pts = series.map((d, i) => d.accuracy === null ? null : [pad + (i * (W - pad * 2)) / (series.length - 1), H - d.accuracy * (H - 10)]);
  const root = svg('svg', { viewBox: `0 0 ${W} ${H + 20}`, role: 'img', 'aria-label': '정답률' });
  for (const p of [0.5, 1]) root.append(svg('line', { x1: pad, x2: W - pad, y1: H - p * (H - 10), y2: H - p * (H - 10), stroke: '#eee9da', 'stroke-dasharray': '3 3' }));
  root.append(svg('text', { x: 0, y: 14, 'font-size': 9, fill: '#8a8577' }, '100%'));
  const segs = [];
  let cur = [];
  pts.forEach(p => { if (p) cur.push(p); else if (cur.length) { segs.push(cur); cur = []; } });
  if (cur.length) segs.push(cur);
  segs.forEach(sg => root.append(svg('polyline', { points: sg.map(p => p.join(',')).join(' '), fill: 'none', stroke: '#1cb0f6', 'stroke-width': 3, 'stroke-linejoin': 'round' })));
  pts.forEach(p => p && root.append(svg('circle', { cx: p[0], cy: p[1], r: 3.5, fill: '#1cb0f6' })));
  return root;
}

export function recordsScreen(el) {
  const { state } = app;
  const today = app.today();
  const series = dailySeries(state, today, 14);
  const acc = accuracySeries(state, today, 14);
  const wrong = topWrongWords(state, app.basicIndex, 20);
  const plays = Object.entries(gamePlayCounts(state)).sort((a, b) => b[1] - a[1]);
  const lv = levelFromXp(state.stats.xp);
  const week = series.slice(-7);
  const voice = hasEnglishVoice();
  const stat = (n, label) => h('div', { class: 'card center' }, h('div', { style: { fontSize: '22px', fontWeight: 900 } }, n), h('div', { class: 'muted' }, label));

  el.append(h('div', { class: 'screen' },
    header('기록 확인'),
    h('div', { class: 'grid3' },
      stat(`🔥 ${currentStreak(state, today)}`, '연속 출석'),
      stat(`Lv.${lv.level}`, '레벨'),
      stat(knownCount(state), '익힌 단어')),
    h('div', { class: 'card col' },
      h('b', {}, '최근 14일 학습량'),
      h('div', { class: 'muted' }, '🟩 새 단어  🟦 복습  ✓ 목표 달성'),
      h('div', { class: 'chart' }, barChart(series)),
      h('div', { class: 'muted' }, `최근 7일: 목표 달성 ${week.filter(d => d.goalMet).length}일 · ${week.reduce((a, d) => a + d.rounds, 0)}판 · ${week.reduce((a, d) => a + d.minutes, 0)}분`)),
    h('div', { class: 'card col' }, h('b', {}, '정답률'), acc.some(a => a.accuracy !== null) ? h('div', { class: 'chart' }, lineChart(acc)) : h('div', { class: 'muted' }, '아직 기록이 없어요')),
    h('div', { class: 'card col' }, h('b', {}, '자주 틀리는 단어'),
      wrong.length ? wrong.map((x, i) => h('div', { class: 'list-row' },
        h('span', { class: 'muted' }, `${i + 1}`),
        voice ? h('button', { class: 'btn-ghost', onclick: () => speak(x.word.en) }, '🔊') : null,
        h('b', {}, x.word.en), h('span', { class: 'muted grow' }, (x.word.ko || []).join(', ')),
        h('span', { style: { color: 'var(--red)', fontWeight: 800 } }, `✗${x.wrong}`))) : h('div', { class: 'muted' }, '틀린 단어가 아직 없어요')),
    grammarCard(state),
    h('div', { class: 'card col' }, h('b', {}, '게임별 플레이 횟수'),
      plays.length ? plays.map(([g, n]) => h('div', { class: 'list-row' }, h('span', {}, GAMES[g]?.emoji || (VERB_GAMES[g] ? '🏃' : '🎮')), h('span', { class: 'grow' }, (GAMES[g] || VERB_GAMES[g])?.name || g), h('b', {}, `${n}판`))) : h('div', { class: 'muted' }, '아직 기록이 없어요'))));
}

// 문법(조동사·의문사·전치사): 모은 별과 자주 틀리는 뜻
function grammarCard(state) {
  const sum = grammarSummary(state);
  const weak = weakGrammar(state, 5);
  return h('div', { class: 'card col' }, h('b', {}, '자주 틀리는 문법'),
    h('div', { class: 'muted' }, sum.sets.map(g => `${g.set.label} ★${g.topics.reduce((n, t) => n + t.stars, 0)}/${g.topics.length * 3}`).join(' · ')),
    weak.length ? weak.map((t, i) => h('div', { class: 'list-row' },
      h('span', { class: 'muted' }, `${i + 1}`),
      h('span', { class: 'grow' }, h('b', {}, t.words.join(' / ')), h('div', { class: 'muted' }, `${t.label} · ${t.meaning}`)),
      h('span', { style: { color: 'var(--red)', fontWeight: 800, whiteSpace: 'nowrap' } }, `정답률 ${Math.round(t.rate * 100)}%`))) : h('div', { class: 'muted' }, '틀린 문법이 아직 없어요'));
}
