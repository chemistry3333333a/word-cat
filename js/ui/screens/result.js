import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { speak, hasEnglishVoice } from '../tts.js';
import { sfx } from '../sfx.js';
import { levelFromXp } from '../../core/rewards.js';
import { GAMES } from '../../core/games.js';

export function resultScreen(el) {
  const r = app.lastResult;
  if (!r) { setTimeout(() => go('#home', { replace: true }), 0); return; }
  app.lastResult = null; // 뒤로 가기로 다시 열려도 축하 화면이 반복되지 않게
  const { result, outcome, gameId, words, fromMap, zoneClear, mapBossWin } = r;
  const byKey = new Map(words.map(w => [w.key, w]));
  const wrongKeys = [...new Set(result.answers.filter(a => a.kind === 'answer' && !a.correct).map(a => a.key))];
  const wrong = wrongKeys.map(k => byKey.get(k)).filter(Boolean);
  const lv = levelFromXp(app.state.stats.xp);
  const voice = hasEnglishVoice();

  const stars = h('div', { class: 'stars' }, [1, 2, 3].map(i => h('span', { class: i <= outcome.stars ? 'pop' : 'off' }, '⭐')));
  const screen = h('div', { class: 'screen' },
    h('div', { class: 'muted center', style: { marginTop: '12px' } }, `${GAMES[gameId].emoji} ${GAMES[gameId].name}`),
    stars,
    h('div', { class: 'celebrate' }, outcome.stars === 3 ? '완벽해! 🎉' : outcome.stars === 2 ? '잘했어! 👍' : '끝까지 해냈어! 💪'),
    h('div', { class: 'row', style: { justifyContent: 'center', gap: '16px', fontWeight: 800 } },
      h('span', {}, `+${outcome.xp} XP`), h('span', {}, `⭐ +${outcome.stars}`), h('span', {}, `Lv.${lv.level}`)),
    result.newBest ? h('div', { class: 'banner gold' }, '🏆 신기록!') : null,
    result.bossWin ? h('div', { class: 'banner purple' }, '🐲 보스 처치! 보물상자를 받았어!') : null,
    mapBossWin ? h('div', { class: 'banner purple' }, '🐲 구역 보스를 물리쳤어!') : null,
    wrong.length ? h('div', { class: 'card wrong-list' }, h('b', {}, `다시 볼 단어 ${wrong.length}개`),
      wrong.map(w => h('div', { class: 'item' },
        voice ? h('button', { class: 'speak-btn', onclick: () => speak(w.en) }, '🔊') : null,
        h('b', {}, w.en), h('span', { class: 'muted grow' }, w.ko.join(', '))))) : null,
    h('div', { class: 'spacer' }),
    h('div', { class: 'row' },
      h('button', { class: 'btn grow', onclick: () => go('#home', { replace: true }) }, '홈으로'),
      fromMap ? h('button', { class: 'btn btn-primary grow', onclick: () => go('#map', { replace: true }) }, '지도로')
        : h('button', { class: 'btn btn-primary grow', onclick: () => go(`#play/${app.lastPlay || gameId}`, { replace: true }) }, '한 판 더')));
  el.append(screen);
  sfx.play(outcome.stars === 3 ? 'win' : 'ok');

  const overlays = [];
  if (outcome.levelUp) overlays.push(['🎊', `레벨 업! Lv.${lv.level}`, '새 꾸미기 아이템을 확인해 봐!', 'levelup']);
  if (outcome.goal?.justMet) overlays.push(['🏅', '오늘 목표 달성!', outcome.goal.chest ? '7일 연속! 보물상자를 받았어 🎁' : `연속 ${app.state.stats.streak}일째! 내일도 만나자`, 'win']);
  if (zoneClear) overlays.push(['👑', '구역 완료!', '이 구역을 정복했어. 정말 멋져!', 'win']);
  const showNext = () => {
    const o = overlays.shift();
    if (!o) return;
    sfx.play(o[3]);
    const ov = h('div', { class: 'overlay-full', onclick: () => { ov.remove(); showNext(); } },
      h('div', { style: { fontSize: '96px' } }, o[0]), h('h2', {}, o[1]), h('p', { class: 'muted' }, o[2]),
      h('button', { class: 'btn btn-primary btn-big' }, '좋아!'));
    document.body.append(ov);
  };
  setTimeout(showNext, 500);
  return () => document.querySelectorAll('.overlay-full').forEach(x => x.remove());
}
