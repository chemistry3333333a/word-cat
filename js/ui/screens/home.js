import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { dayProgress, currentStreak, useShields, shieldSaved, SHIELD_MAX } from '../../core/goals.js';
import { levelFromXp, activeEvents } from '../../core/rewards.js';
import { openChest } from '../../core/chest.js';
import { GAMES, GROUPS } from '../../core/games.js';
import { buildGameMap } from '../../core/game-map.js';
import { buildVerbMap, VERB_GAMES } from '../../core/verb-map.js';
import { nodeLabel } from '../../core/map-topics.js';
import { sfx } from '../sfx.js';
import { clear as clearFx } from '../fx.js';
import { partyOverlay, chestOverlay, avatarOf, medalArt } from '../cheers.js';
import { catGreeting, birthdayPartyDue } from '../../core/cat-talk.js';
import { currentScene, scenePage } from '../scene.js';
import { SCENES, iconSvg, gameIconSvg, chestSvg, bossSvg, FLAME, GROUP_ICON } from '../map-art.js';
import { backupDue, backupPromptDue } from '../../core/stats.js';
import { saveBackupFile } from '../backup-file.js';
import { dueSummary, reviewPlan } from '../../core/progress.js';
import { wrongNoteCount } from '../../core/notes.js';
import { placementDone } from '../../core/placement.js';
import { levelUpOffer, acceptLevelUp } from '../../core/games.js';
import { STAGE_NAMES } from '../../core/words.js';
import { confirmDialog, toast } from '../dom.js';
import { daysBetween } from '../../core/date.js';
import { grammarSummary } from './grammar.js';
import { buildDex, PACK_SIZE } from '../../core/dex.js';
import { packLabel } from './dex.js';
import { todayMissions, MISSION_STARS } from '../../core/missions.js';
import { hasEnglishVoice } from '../tts.js';

export function availableStars(state) {
  return state.stats.stars - state.stats.starsSpent;
}

function bubbleText(state, today, prog, ev) {
  const hi = catGreeting(state, today);
  if (hi) return hi;
  if (ev.chestReady) return '보물상자가 도착했어! 눌러 봐 🎁';
  if (ev.bossOpen && !ev.bossBeaten) return '주말 보스가 나타났어! 🐲';
  if (!prog.met && prog.dueLeft) return `복습 먼저 하자! ${prog.dueLeft}개 남았어`;
  if (prog.met) return '오늘 목표 끝! 최고야! 🎉';
  const rest = prog.parts.map(p => ({ ...p, left: Math.max(0, p.target - p.done) })).find(p => p.left > 0);
  if (!rest) return '오늘도 힘내자!';
  const unit = rest.label === '시간' ? '분' : rest.label === '판 수' ? '판' : '개';
  return `${rest.label} ${rest.left}${unit} 남았어!`;
}

function mapCard(state, map, zone) {
  if (!zone) return null;
  const n = map.nodes[map.current];
  return h('button', { class: 'home-panel home-map', onclick: () => go('#map') },
    h('span', { class: 'home-medal', html: iconSvg(n ? nodeLabel(n, state.settings.activeListId === 'basic').icon : 'trophy') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '단어 지도'), h('small', {}, `${SCENES[zone.no % SCENES.length].name} ${zone.done} / ${zone.nodes.length}칸`)),
      h('span', { class: 'map-seg' }, zone.nodes.map(x => h('i', { class: x.status === 'done' ? 'on' : '' }))),
      h('small', {}, n ? `지금 ${n.no}번 칸 · ${nodeLabel(n, state.settings.activeListId === 'basic').title}` : '모든 칸을 끝냈어!')));
}

function gameMapCard(state) {
  const map = buildGameMap(state), zone = map.zones[map.zone], g = GAMES[map.current.key];
  return h('button', { class: 'home-panel home-map', onclick: () => go('#gamemap') },
    h('span', { class: `home-medal g-${g.group}`, html: gameIconSvg(g.id) }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '게임 지도'), h('small', {}, `${map.zone + 1}단계 ${zone.theme.name} ${zone.done} / ${zone.levels.length}`)),
      h('span', { class: 'map-seg' }, zone.levels.map(x => h('i', { class: x.status === 'done' ? 'on' : '' }))),
      h('small', {}, `지금 할 게임 · ${map.current.king ? '👑 왕 보스전' : map.current.boss ? '보스전' : map.current.special ? '특별 사건' : g.name}`)));
}

function verbMapCard(state) {
  const map = buildVerbMap(state), zone = map.zones[map.zone], g = VERB_GAMES[map.current?.game];
  return h('button', { class: 'home-panel home-map g-build', onclick: () => go('#verbmap') },
    h('span', { class: 'home-medal', html: g ? gameIconSvg(g.icon) : iconSvg('trophy') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '동사 지도'), h('small', {}, `${map.zone + 1}구역 ${zone.done} / ${zone.levels.length}칸`)),
      h('span', { class: 'map-seg' }, zone.levels.map(x => h('i', { class: x.status === 'done' ? 'on' : '' }))),
      h('small', {}, g ? `지금 할 공부 · ${g.name}` : '동사 100개를 모두 익혔어!')));
}

// 오늘 복습(간격 반복): 잊어버리기 직전인 단어. 다 했으면 다음 복습 날
function dueCard(state, today) {
  const sum = dueSummary(state, app.basicIndex, today);
  if (!sum.total) return null;
  const all = sum.due.length, n = Math.min(all, reviewPlan(state, app.basicIndex, today).due); // 밀린 것이 많아도 오늘 몫만
  const when = d => { const k = daysBetween(today, d); return k === 1 ? '내일' : k === 2 ? '모레' : `${k}일 뒤`; };
  return h('button', { class: `home-panel home-map home-due${n ? ' hot' : ''}`, onclick: () => (all ? go('#play/due') : go('#games')) },
    h('span', { class: 'home-medal', html: iconSvg(n ? 'clock' : 'star') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, n ? '오늘 복습' : '오늘 복습 끝!'), h('small', {}, n ? `${n}개`  : `${sum.total}개 기억 중`)),
      h('small', {}, n ? `잊어버리기 직전! ${sum.due.slice(0, 3).map(w => w.en).join(', ')}${n > 3 ? ' …' : ''}` : all ? `더 하고 싶으면 ${all}개 남았어` : sum.next ? `다음 복습: ${when(sum.next)} ${sum.nextCount}개` : '')));
}

// 오답 노트: 틀린 문장이 있을 때만
function notesCard(state) {
  const n = wrongNoteCount(state);
  if (!n) return null;
  return h('button', { class: 'home-panel home-map', onclick: () => go('#notes') },
    h('span', { class: 'home-medal', html: iconSvg('book') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '오답 노트'), h('small', {}, `${n}문장`)),
      h('small', {}, '틀린 문장을 듣고, 읽고, 다시 풀어 봐')));
}

function dexCard(state) {
  const dex = buildDex(state, app.basicIndex);
  return h('button', { class: 'home-panel home-map', onclick: () => go('#dex') },
    h('span', { class: 'home-medal', html: iconSvg('trophy') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '단어 도감'), h('small', {}, `카드 ${dex.got}장`)),
      h('small', {}, dex.ready.length ? `다 모은 묶음 ${dex.ready.length}개! 금색으로 바꿔 봐 ✨` : dex.next ? `‘${packLabel(dex.next).title}’ ${PACK_SIZE - dex.next.got}장만 더 모으면 완성!` : '세 번 맞힌 단어가 카드가 돼')));
}

// 오늘의 미션 3개: 누르면 그 미션을 할 수 있는 곳으로 간다
function missionCard({ list, left, chest }) {
  if (chest) return h('div', { class: 'home-panel home-missions met' }, h('b', {}, '📋 오늘의 미션 끝!'), h('small', {}, '내일 새로운 미션 3개가 기다려'));
  return h('div', { class: 'home-panel home-missions' },
    h('span', { class: 'home-map-row' }, h('b', {}, '📋 오늘의 미션'), h('small', {}, `${list.length - left} / ${list.length}`)),
    list.map(m => h('button', { class: `home-mission${m.done ? ' done' : ''}`, disabled: m.done, onclick: () => go(m.go) },
      h('span', { class: 'home-mission-ic', 'aria-hidden': 'true' }, m.done ? '✔' : m.icon),
      h('span', { class: 'grow' }, m.text),
      h('span', { class: 'n' }, m.done ? '완료' : m.target > 1 ? `${m.n} / ${m.target}` : `⭐ ${MISSION_STARS}`))),
    h('small', {}, `하나마다 별 ${MISSION_STARS}개, 다 하면 보물상자 🎁`));
}

function grammarMapCard(state) {
  const sum = grammarSummary(state);
  return h('button', { class: 'home-panel home-map g-quiz', onclick: () => go('#grammar') },
    h('span', { class: 'home-medal', html: gameIconSvg('X') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '문법 지도'), h('small', {}, `별 ${sum.stars} / ${sum.max}`)),
      h('span', { class: 'map-seg' }, sum.sets.map(g => h('i', { class: g.topics.some(t => t.stars) ? 'on' : '', style: { flex: g.topics.length } }))),
      h('small', {}, sum.next ? `다음에 볼 뜻 · ${sum.next.label} ${sum.next.words[0]}` : '문법 별을 모두 모았어!')));
}

export function homeScreen(el) {
  const { state } = app;
  const today = app.today();
  if (useShields(state, today)) app.save();
  const prog = dayProgress(state, today, app.basicIndex);
  const hadMissions = !!state.days[today]?.missions;
  const missions = todayMissions(state, app.basicIndex, today, { hasVoice: hasEnglishVoice() });
  if (!hadMissions) app.save();
  const ev = activeEvents(state, today);
  const lv = levelFromXp(state.stats.xp);
  const { map, zone, scene } = currentScene();

  const notes = [];
  const note = (art, text, onclick) => notes.push(h(onclick ? 'button' : 'div', { class: 'home-panel home-note', onclick }, h('span', { class: 'home-note-art', html: art }), h('b', { class: 'grow' }, text), onclick ? h('span', { class: 'home-go', 'aria-hidden': 'true' }, '›') : null));
  if (shieldSaved(state, today)) note('<span class="home-shield-big">🛡️</span>', `보호권이 지켜 줬어! ${currentStreak(state, today)}일 연속 그대로야`);
  if (ev.chestReady) note(chestSvg('open'), '보물상자 열기', () => {
    const r = openChest(state);
    app.save();
    sfx.play('win');
    chestOverlay(r, () => go('#home'));
  });
  if (ev.bossOpen && !ev.bossBeaten) note(bossSvg(), '주말 오답 보스전이 열렸어!', () => go('#play/I'));
  // 생일이면 한 해에 한 번 축하 화면
  if (birthdayPartyDue(state, today)) {
    state.stats.birthdayParty = today.slice(0, 4);
    app.save();
    setTimeout(() => { if (el.isConnected) { sfx.play('win'); partyOverlay({ art: medalArt({ icon: 'star' }), title: `생일 축하해${state.profile.name ? ', ' + state.profile.name : ''}! 🎂`, text: '냥이가 오늘 하루 제일 크게 응원할게냥!' }); } }, 400);
  }
  // 새 단어가 너무 쉬우면 한 단계 올리자고
  const up = levelUpOffer(state, today);
  if (up) note(`<span class="home-medal">${iconSvg('bolt')}</span>`, `😎 너무 쉽지? ${STAGE_NAMES[up.to]} 단어로 올라가 볼까?`, async () => {
    if (await confirmDialog(`${STAGE_NAMES[up.to]} 단어부터 배울까? ${STAGE_NAMES[up.from]} 단어 중 아직 안 본 건 건너뛰어. (⚙️ → 단어장에서 되돌릴 수 있어)`, { ok: '올라가기', cancel: '그대로 할래' })) {
      acceptLevelUp(state, up);
      toast(`${STAGE_NAMES[up.to]} 단어부터 시작할게!`);
    } else state.stats.levelUpAsked = today;
    app.save();
    go('#home', { replace: true });
  });
  // 수준 진단을 안 했으면(기본 단어장일 때) 권한다
  if (!placementDone(state) && state.settings.activeListId === 'basic') note(`<span class="home-medal">${iconSvg('star')}</span>`, '📏 내 단어 수준 찾기 (2분)', () => go('#placement'));
  // 오늘 공부했고 백업할 때가 됐으면 한 번 눌러 저장
  if (backupPromptDue(state, today)) note(`<span class="home-medal">${iconSvg('book')}</span>`, '💾 오늘 기록 저장하기', async () => { if (await saveBackupFile()) go('#home', { replace: true }); });
  if (ev.doubleXp) note(`<span class="home-medal">${iconSvg('bolt')}</span>`, '오늘은 경험치 2배!');

  el.append(scenePage(scene, 1000,
    h('div', { class: 'home-bar' },
      h('span', { class: 'home-stat' }, h('span', { html: FLAME, 'aria-hidden': 'true' }), `${currentStreak(state, today)}일`,
        h('button', { class: 'home-shield', 'aria-label': `연속 출석 보호권 ${state.stats.shields}개`, onclick: () => toast(`보호권 ${state.stats.shields}개! 하루 빠져도 연속 출석을 지켜 줘. 7일 연속마다 1개씩, ${SHIELD_MAX}개까지 모을 수 있어`, 4000) }, `🛡️${state.stats.shields}`)),
      h('span', { class: 'home-stat' }, h('span', { class: 'home-star', html: iconSvg('star'), 'aria-hidden': 'true' }), availableStars(state)),
      h('span', { class: 'home-stat grow' }, `Lv.${lv.level}`, h('span', { class: 'home-xp', role: 'img', 'aria-label': `다음 레벨까지 ${lv.need - lv.into} XP` }, h('i', { style: { width: `${Math.min(100, lv.into / lv.need * 100)}%` } }))),
      h('button', { class: `home-gear${backupDue(state, today) ? ' dot-alert' : ''}`, 'aria-label': '관리자', onclick: () => go('#admin/home') }, '⚙️')),
    h('div', { class: 'home-hero' },
      h('div', { class: 'home-say' }, bubbleText(state, today, prog, ev)),
      h('button', { class: `home-cat${scene === 1 ? ' sea' : ''}`, 'aria-label': '내 캐릭터 꾸미기', onclick: () => go('#avatar') }, avatarOf(state, 132))),
    h('div', { class: `home-panel home-goal${prog.met ? ' met' : ''}` },
      h('b', {}, prog.met ? '오늘 목표 달성!' : '오늘의 목표'),
      prog.parts.map(p => h('div', { class: 'home-goal-row' }, h('span', {}, p.label),
        h('span', { class: 'home-track' }, h('i', { style: { width: `${p.target ? Math.min(100, p.done / p.target * 100) : 100}%` } })),
        h('span', { class: 'n' }, `${p.done} / ${p.target}`))),
      prog.eased ? h('small', { class: 'home-goal-tip' }, prog.parts[0].target ? '복습할 단어가 많아서 새 단어를 줄였어' : '복습할 단어가 많아서 새 단어는 잠깐 쉬어') : null),
    h('button', { class: 'home-start', onclick: () => go('#play/quick') }, '바로 시작'),
    notes,
    missionCard(missions),
    dueCard(state, today),
    notesCard(state),
    dexCard(state),
    mapCard(state, map, zone),
    gameMapCard(state),
    verbMapCard(state),
    grammarMapCard(state),
    h('div', { class: 'home-panel home-games' },
      h('div', { class: 'home-grid' }, GROUPS.map(g => h('button', { class: `home-group g-${g.id}`, onclick: () => go(`#games?group=${g.id}`) }, h('span', { class: 'home-medal', html: iconSvg(GROUP_ICON[g.id]) }), g.name))),
      h('button', { class: 'home-all', onclick: () => go('#games') }, '모든 게임 보기'))));
  // 켜 둔 채 자정이 지나면 새 날짜로 다시 그린다(오늘의 목표·연속 출석·주말 보스)
  const stopDayWatch = watchDayChange(today, () => go('#home', { replace: true }));
  return () => { stopDayWatch(); clearFx(); };
}

// 날짜가 바뀌었는지 1분마다, 그리고 화면으로 돌아올 때 확인한다. 반환: 정리 함수
export function watchDayChange(today, onChange, now = () => app.today()) {
  const check = () => { if (document.visibilityState !== 'hidden' && now() !== today) onChange(); };
  const id = setInterval(check, 60000);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('focus', check);
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check); };
}
