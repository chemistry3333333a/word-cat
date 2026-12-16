import { app } from '../../app.js';
import { h, toast } from '../dom.js';
import { go } from '../router.js';
import { drawAvatar } from '../avatar-svg.js';
import { dayProgress, currentStreak } from '../../core/goals.js';
import { levelFromXp, activeEvents, openChest } from '../../core/rewards.js';
import { GROUPS } from '../../core/games.js';
import { sfx } from '../sfx.js';
import { backupDue } from '../../core/stats.js';

export function availableStars(state) {
  return state.stats.stars - state.stats.starsSpent;
}

function bubbleText(state, today, prog, ev) {
  if (ev.chestReady) return '보물상자가 도착했어! 눌러 봐 🎁';
  if (ev.bossOpen && !ev.bossBeaten) return '주말 보스가 나타났어! 🐲';
  if (prog.met) return '오늘 목표 끝! 최고야! 🎉';
  const rest = prog.parts.map(p => ({ ...p, left: Math.max(0, p.target - p.done) })).find(p => p.left > 0);
  if (!rest) return '오늘도 힘내자!';
  const unit = rest.label === '시간' ? '분' : rest.label === '판 수' ? '판' : '개';
  return `${rest.label} ${rest.left}${unit} 남았어!`;
}

const GOAL_ICON = { '새 단어': '🌱', '복습': '🔁', '시간': '⏱', '판 수': '🎮' };

export function homeScreen(el) {
  const { state } = app;
  const today = app.today();
  const prog = dayProgress(state, today, app.basicIndex);
  const ev = activeEvents(state, today);
  const lv = levelFromXp(state.stats.xp);
  const ch = state.profile.character;

  const avatar = h('div', { class: 'avatar', onclick: () => go('#avatar'), style: { cursor: 'pointer' } }, drawAvatar(ch, state.avatar.equipped[ch], 110));
  const adminBtn = h('button', { class: `btn-ghost${backupDue(state, today) ? ' dot-alert' : ''}`, 'aria-label': '관리자', onclick: () => go('#admin/home') }, '⚙️');

  const banners = [];
  if (ev.chestReady) banners.push(h('div', {
    class: 'banner gold', onclick: () => { const r = openChest(state); app.save(); sfx.play('win'); toast(`보물상자에서 ⭐ ${r.stars}개가 나왔어!`); go('#home'); },
  }, '🎁 보물상자 열기!'));
  if (ev.bossOpen && !ev.bossBeaten) banners.push(h('div', { class: 'banner purple', onclick: () => go('#play/I') }, '🐲 주말 오답 보스전이 열렸어!'));
  if (ev.doubleXp) banners.push(h('div', { class: 'banner blue' }, '⚡ 오늘은 경험치 2배 데이!'));

  el.append(h('div', { class: 'screen' },
    h('div', { class: 'topbar home-top' },
      h('span', { class: 'pill streak' }, `🔥 ${currentStreak(state, today)}일`),
      h('span', { class: 'pill' }, `⭐ ${availableStars(state)}`),
      h('span', { class: 'pill lv' }, `Lv.${lv.level}`),
      adminBtn),
    h('div', { class: 'hero' }, h('div', { class: 'home-stage' }, avatar), h('div', { class: 'bubble grow' }, bubbleText(state, today, prog, ev))),
    h('div', { class: `card col goal-card${prog.met ? ' met' : ''}` },
      h('div', { class: 'row' }, h('b', { class: 'grow' }, prog.met ? '오늘 목표 달성! ✅' : '오늘의 목표'), h('span', { class: 'muted' }, `Lv.${lv.level} · ${lv.into}/${lv.need} XP`)),
      prog.parts.map(p => h('div', {},
        h('div', { class: 'bar-label' }, h('span', {}, `${GOAL_ICON[p.label] || '🎯'} ${p.label}`), h('span', {}, `${p.done} / ${p.target}`)),
        h('div', { class: 'bar' }, h('i', { style: { width: `${p.target ? Math.min(100, (p.done / p.target) * 100) : 100}%` } }))))),
    banners,
    h('button', { class: 'btn btn-primary btn-big start-btn', onclick: () => go('#play/quick') }, '▶ 바로 시작'),
    h('div', { class: 'grid2' }, GROUPS.map(g => h('button', { class: `btn group-btn g-${g.id}`, onclick: () => go(`#games?group=${g.id}`) }, h('span', { class: 'e' }, g.emoji), g.name))),
    h('button', { class: 'btn', onclick: () => go('#games') }, '🎮 모든 게임 보기')));
}
