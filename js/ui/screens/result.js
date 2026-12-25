import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { speak, hasEnglishVoice } from '../tts.js';
import { sfx } from '../sfx.js';
import { burst, partyFor, clear as clearFx } from '../fx.js';
import { partyOverlay, medalArt, avatarOf } from '../cheers.js';
import { currentScene, scenePage } from '../scene.js';
import { iconSvg, gameIconSvg } from '../map-art.js';
import { themeOf } from '../../core/game-map.js';
import { levelFromXp } from '../../core/rewards.js';
import { GAMES } from '../../core/games.js';
import { MISSION_STARS } from '../../core/missions.js';
import { backupPromptDue } from '../../core/stats.js';
import { saveBackupFile } from '../backup-file.js';

export function resultScreen(el) {
  const r = app.lastResult;
  if (!r) { setTimeout(() => go('#home', { replace: true }), 0); return; }
  app.lastResult = null; // 뒤로 가기로 다시 열려도 축하 화면이 반복되지 않게
  const { result, outcome, gameId, words, back, passed, zoneClear, mapBossWin } = r;
  const game = r.game || { ...GAMES[gameId], icon: gameId }; // 동사 지도는 자기 게임 정보를 넘긴다
  const byKey = new Map(words.map(w => [w.key, w]));
  const wrongKeys = [...new Set(result.answers.filter(a => a.kind === 'answer' && !a.correct).map(a => a.key))];
  const wrong = wrongKeys.map(k => byKey.get(k)).filter(Boolean);
  const lv = levelFromXp(app.state.stats.xp);
  const voice = hasEnglishVoice();

  const scene = r.scene ?? currentScene().scene;

  const overlays = [];
  if (outcome.levelUp) overlays.push([medalArt({ text: lv.level }), `레벨 업! Lv.${lv.level}`, '새 꾸미기 아이템을 확인해 봐!', 'levelup']);
  if (outcome.goal?.justMet) overlays.push([medalArt({ icon: 'star' }), '오늘 목표 달성!', outcome.goal.chest ? `${app.state.stats.streak}일 연속! 보물상자${outcome.goal.shield ? '와 보호권 🛡️' : ''}를 받았어` : `연속 ${app.state.stats.streak}일째! 내일도 만나자`, 'win']);
  if (r.missions?.chest) overlays.push([h('div', { class: 'party-art party-emoji' }, '🎁'), '오늘의 미션 3개 성공!', '보물상자를 받았어. 홈에서 열어 봐!', 'win']);
  if (zoneClear) overlays.push([medalArt({ icon: 'trophy' }), '구역 완료!', '이 구역을 정복했어. 정말 멋져!', 'win']);
  if (passed?.king) {
    const { item, stars } = passed.king;
    overlays.push([h('div', { class: 'party-art party-emoji' }, item?.icon || '👑'), '왕 보스를 이겼어!', [item && `‘${item.name}’ 획득! 내 캐릭터에서 입어 봐.`, stars && `별 ${stars}개도 받았어`].filter(Boolean).join(' '), 'win']);
  }
  if (passed?.zoneUp) overlays.push([medalArt({ text: passed.zone + 2 }), `${passed.zone + 2}단계로 올라갔어!`, `이번 주제는 ${themeOf(passed.zone + 1).emoji} ${themeOf(passed.zone + 1).name}! 어떤 게임이 기다릴까?`, 'levelup']);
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
  const retry = passed && !passed.cleared && !passed.replay;
  const cards = r.cards?.words || [];
  const news = [...(r.missions?.finished || []).map(m => `📋 ${m.text} 성공! ⭐+${MISSION_STARS}`), cards.length && `📖 새 카드 ${cards.length}장! ${cards.slice(0, 3).map(w => w.en).join(', ')}${cards.length > 3 ? ' …' : ''}`, r.cards?.packs.length && '도감 한 묶음을 다 모았어! 금색으로 바꿔 봐', result.newBest && '신기록!', result.bossWin && '보스 처치! 보물상자를 받았어!', mapBossWin && '보스를 물리쳤어!', outcome.feverXp > 0 && `🔥 피버 보너스 +${outcome.feverXp} XP`, outcome.boostXp > 0 && `🎟️ XP 2배 티켓 +${outcome.boostXp} XP${outcome.boostLeft ? ` (${outcome.boostLeft}판 남음)` : ''}`, passed?.first && !passed.boss && '통과! 다음 게임이 열렸어'].concat(retry ? (passed.boss ? '아깝다! 보스를 다시 만나러 가 볼까?' : `별 ${passed.need}개를 받으면 통과야. 다시 해 볼까?`) : []).filter(Boolean);
  const xpEl = h('span', {}, '+0 XP');
  const finishNow = () => {
    won.forEach(s => s.querySelector('.won')?.classList.add('in'));
    xpEl.textContent = `+${outcome.xp} XP`;
  };

  el.append(scenePage(scene, 1000,
    h('div', { class: `game-title g-${game.group}` }, h('span', { html: gameIconSvg(game.icon) }), game.name),
    h('div', { class: 'home-hero result-hero' },
      h('div', { class: 'result-stars', role: 'img', 'aria-label': `별 ${outcome.stars}개` }, won),
      h('div', { class: `result-cat s${outcome.stars}${scene === 1 ? ' sea' : ''}` }, avatarOf(app.state, 124))),
    h('div', { class: 'home-panel' },
      h('div', { class: 'celebrate' }, outcome.stars === 3 ? '완벽해!' : outcome.stars === 2 ? '잘했어!' : '끝까지 해냈어!'),
      h('div', { class: 'result-nums' }, xpEl, h('span', {}, `별 +${outcome.stars}`), h('span', {}, `Lv.${lv.level}`)),
      news.length ? h('div', { class: 'result-news' }, news.map(t => h('b', {}, t))) : null),
    backupPanel(),
    wrong.length ? h('div', { class: 'home-panel' }, h('b', {}, `다시 볼 ${GAMES[result.gameId]?.apart ? '문장' : '단어'} ${wrong.length}개`),
      wrong.map(w => h('div', { class: GAMES[result.gameId]?.apart ? 'wrong-item long' : 'wrong-item' },
        voice ? h('button', { class: 'speak-btn', 'aria-label': '발음 듣기', onclick: () => speak(w.en) }, '🔊') : null,
        h('b', {}, w.en), h('span', { class: 'muted grow' }, w.ko.join(', '))))) : null,
    h('div', { class: 'spacer' }),
    h('div', { class: 'result-acts' },
      retry ? h('button', { class: 'home-plain', onclick: leave(back) }, back === '#dex' ? '도감으로' : back === '#notes' ? '노트로' : '지도로') : h('button', { class: 'home-plain', onclick: leave('#home') }, '홈으로'),
      retry ? h('button', { class: 'home-start', onclick: leave(r.retry || `#play/level?z=${passed.zone}&g=${gameId}`) }, '다시 도전')
        : back ? h('button', { class: 'home-start', onclick: leave(back) }, back === '#dex' ? '도감으로' : back === '#notes' ? '노트로' : '지도로')
        : h('button', { class: 'home-start', onclick: leave(`#play/${app.lastPlay || gameId}`) }, '한 판 더'))));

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

// 오늘 목표를 채웠거나 세 판 넘게 했으면: 오늘 기록을 파일로 저장하자고 권한다
function backupPanel() {
  const { state } = app;
  const today = app.today();
  const day = state.days[today];
  if (!backupPromptDue(state, today) || !(day?.goalMet || day?.rounds >= 3)) return null;
  const panel = h('div', { class: 'home-panel bk-panel' },
    h('b', {}, '💾 오늘 공부 기록을 저장해 둘까?'),
    h('small', { class: 'muted' }, '폰을 바꾸거나 기록이 지워져도 되살릴 수 있어'),
    h('div', { class: 'gm-acts' },
      h('button', { class: 'btn', onclick: () => { state.settings.backupSnoozed = today; app.save(); panel.remove(); } }, '나중에'),
      h('button', { class: 'btn btn-primary', onclick: async () => { if (await saveBackupFile()) panel.remove(); } }, '저장하기')));
  return panel;
}
