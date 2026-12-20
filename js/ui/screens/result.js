import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { speak, hasEnglishVoice } from '../tts.js';
import { sfx } from '../sfx.js';
import { burst, partyFor, clear as clearFx } from '../fx.js';
import { partyOverlay, medalArt, avatarOf } from '../cheers.js';
import { SCENES, sceneSvg, iconSvg } from '../map-art.js';
import { levelFromXp } from '../../core/rewards.js';
import { GAMES } from '../../core/games.js';
import { buildMap } from '../../core/map.js';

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
  const map = buildMap(app.state, app.basicIndex);
  const zone = map.zones.find(z => z.nodes.some(n => n.id === map.current)) || map.zones.at(-1);

  const scene = (zone?.index || 0) % SCENES.length;

  const overlays = [];
  if (outcome.levelUp) overlays.push([medalArt({ text: lv.level }), `레벨 업! Lv.${lv.level}`, '새 꾸미기 아이템을 확인해 봐!', 'levelup']);
  if (outcome.goal?.justMet) overlays.push([medalArt({ icon: 'star' }), '오늘 목표 달성!', outcome.goal.chest ? '7일 연속! 보물상자를 받았어' : `연속 ${app.state.stats.streak}일째! 내일도 만나자`, 'win']);
  if (zoneClear) overlays.push([medalArt({ icon: 'trophy' }), '구역 완료!', '이 구역을 정복했어. 정말 멋져!', 'win']);
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const showNext = () => {
    const o = overlays.shift();
    if (!o) return;
    timers.forEach(clearTimeout);
    finishNow();
    sfx.play(o[3]);
    partyOverlay({ art: o[0], title: o[1], text: o[2], onClose: showNext });
  };
  // 축하가 남아 있는데 서둘러 나가면 축하부터 보여 준다
  const leave = hash => () => (overlays.length ? showNext() : go(hash, { replace: true }));

  const won = [1, 2, 3].map(i => h('span', { html: `${iconSvg('star').replace('<svg', '<svg class="slot-star"').replace(' fill="#fff"', '')}${i <= outcome.stars ? iconSvg('star').replace('<svg', '<svg class="won"').replace(' fill="#fff"', '') : ''}` }));
  const xpEl = h('span', {}, '+0 XP');
  const finishNow = () => {
    won.forEach(s => s.querySelector('.won')?.classList.add('in'));
    xpEl.textContent = `+${outcome.xp} XP`;
  };

  el.append(h('div', { class: 'screen' },
    h('div', { class: 'muted center', style: { marginTop: '4px' } }, `${GAMES[gameId].emoji} ${GAMES[gameId].name}`),
    h('div', { class: 'result-stage' },
      h('div', { html: sceneSvg(scene, 500) }),
      h('div', { class: 'result-stars', role: 'img', 'aria-label': `별 ${outcome.stars}개` }, won),
      h('div', { class: `result-cat s${outcome.stars}${scene === 1 ? ' sea' : ''}` }, avatarOf(app.state, 124))),
    h('div', { class: 'celebrate' }, outcome.stars === 3 ? '완벽해!' : outcome.stars === 2 ? '잘했어!' : '끝까지 해냈어!'),
    h('div', { class: 'result-nums' }, xpEl, h('span', {}, `별 +${outcome.stars}`), h('span', {}, `Lv.${lv.level}`)),
    result.newBest ? h('div', { class: 'banner gold' }, '🏆 신기록!') : null,
    result.bossWin ? h('div', { class: 'banner purple' }, '🐲 보스 처치! 보물상자를 받았어!') : null,
    mapBossWin ? h('div', { class: 'banner purple' }, '🐲 구역 보스를 물리쳤어!') : null,
    wrong.length ? h('div', { class: 'card wrong-list' }, h('b', {}, `다시 볼 단어 ${wrong.length}개`),
      wrong.map(w => h('div', { class: 'item' },
        voice ? h('button', { class: 'speak-btn', onclick: () => speak(w.en) }, '🔊') : null,
        h('b', {}, w.en), h('span', { class: 'muted grow' }, w.ko.join(', '))))) : null,
    h('div', { class: 'spacer' }),
    h('div', { class: 'row' },
      h('button', { class: 'btn grow', onclick: leave('#home') }, '홈으로'),
      fromMap ? h('button', { class: 'btn btn-primary grow', onclick: leave('#map') }, '지도로')
        : h('button', { class: 'btn btn-primary grow', onclick: leave(`#play/${app.lastPlay || gameId}`) }, '한 판 더'))));

  // 별이 하나씩 쿵쿵 박히고 → 잔치 → (있으면) 레벨 업·목표 달성
  for (let i = 0; i < outcome.stars; i++) later(() => {
    won[i].querySelector('.won').classList.add('in');
    const b = won[i].getBoundingClientRect();
    burst(b.left + b.width / 2, b.top + b.height / 2, { shape: 'star', count: 14, power: 1 + i * .25 });
    sfx.play(`star${i + 1}`);
    sfx.vibrate(20);
  }, 300 + i * 320);
  for (let k = 1; k <= 12; k++) later(() => { xpEl.textContent = `+${Math.round(outcome.xp * k / 12)} XP`; }, 300 + k * 60);
  const end = 300 + outcome.stars * 320;
  later(() => { partyFor(outcome.stars); if (outcome.stars === 3) sfx.play('win'); }, end);
  if (overlays.length) later(showNext, end + 1300);

  return () => {
    timers.forEach(clearTimeout);
    clearFx();
    document.querySelectorAll('.overlay-full').forEach(x => x.remove());
  };
}
