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
import { iconSvg, gameIconSvg, chestSvg, bossSvg, FLAME, GROUP_ICON } from '../map-art.js';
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
import { buildDex } from '../../core/dex.js';
import { todayMissions, MISSION_STARS } from '../../core/missions.js';
import { liveSky, liveScroll } from '../home-live.js';
import { liveCat } from '../live-cat.js';
import { hasEnglishVoice, onVoicesReady } from '../tts.js';
import { canListen } from '../stt.js';
import { suggestGame } from '../../core/suggest.js';
import { dueLines } from '../../core/scenes.js';

const SHIELD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500 20 5.500v6c0 5-3.400 8.400-8 10-4.600-1.600-8-5-8-10v-6z" fill="#3f8fe0"/><path d="M12 2.500 20 5.500v6c0 5-3.400 8.400-8 10z" fill="#2c6fb8"/></svg>';
const GEAR = '<svg viewBox="0 0 24 24" fill="#4a5751" aria-hidden="true"><rect x="10.300" y="1.800" width="3.400" height="5" rx="1.200" transform="rotate(0 12 12)"/><rect x="10.300" y="1.800" width="3.400" height="5" rx="1.200" transform="rotate(45 12 12)"/><rect x="10.300" y="1.800" width="3.400" height="5" rx="1.200" transform="rotate(90 12 12)"/><rect x="10.300" y="1.800" width="3.400" height="5" rx="1.200" transform="rotate(135 12 12)"/><rect x="10.300" y="1.800" width="3.400" height="5" rx="1.200" transform="rotate(180 12 12)"/><rect x="10.300" y="1.800" width="3.400" height="5" rx="1.200" transform="rotate(225 12 12)"/><rect x="10.300" y="1.800" width="3.400" height="5" rx="1.200" transform="rotate(270 12 12)"/><rect x="10.300" y="1.800" width="3.400" height="5" rx="1.200" transform="rotate(315 12 12)"/><circle cx="12" cy="12" r="5.600" fill="none" stroke="#4a5751" stroke-width="3.600"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24"><path d="M6 3.800c0-1.300 1.400-2 2.500-1.300l12 7.900c1 .7 1 2.100 0 2.700l-12 8.300C7.400 22.200 6 21.500 6 20.200z" fill="#e8771a" /></svg>';
let entered = false; // 카드가 차례로 올라오는 건 앱을 연 뒤 첫 홈에서만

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

// 지도 네 개를 한 판에: 아이콘 · 이름 · 짧은 진행
function mapsPanel(state, map, zone) {
  const tile = (hash, name, icon, text, ratio, cls = '') => h('button', { class: `hm-tile ${cls}`, onclick: () => go(hash) },
    h('span', { class: 'home-medal', html: icon }),
    h('span', { class: 'hm-text' }, h('b', {}, name), h('small', {}, text), h('span', { class: 'hm-bar', 'aria-hidden': 'true' }, h('i', { style: { width: `${Math.min(100, ratio * 100)}%` } }))));
  const word = () => {
    const n = map.nodes[map.current];
    return tile('#map', '단어 지도', iconSvg(n ? nodeLabel(n, state.settings.activeListId === 'basic').icon : 'trophy'), n ? `${n.no}번 칸 · ${zone.done}/${zone.nodes.length}` : '모두 끝!', zone.done / zone.nodes.length);
  };
  const gm = buildGameMap(state), gz = gm.zones[gm.zone], game = GAMES[gm.current.key];
  const vm = buildVerbMap(state), vz = vm.zones[vm.zone], verb = VERB_GAMES[vm.current?.game];
  const sum = grammarSummary(state);
  return h('div', { class: 'home-panel hm-tiles' },
    zone ? word() : null,
    tile('#gamemap', '게임 지도', gameIconSvg(game.id), `${gm.zone + 1}단계 · ${gz.done}/${gz.levels.length}`, gz.done / gz.levels.length, `g-${game.group}`),
    tile('#verbmap', '동사 지도', verb ? gameIconSvg(verb.icon) : iconSvg('trophy'), verb ? `${vm.zone + 1}구역 · ${vz.done}/${vz.levels.length}` : '모두 끝!', vz.done / vz.levels.length, 'g-build'),
    tile('#grammar', '문법 지도', gameIconSvg('X'), `별 ${sum.stars}/${sum.max}`, sum.stars / sum.max, 'g-quiz'));
}

// 오늘의 추천 놀이: 새로 생긴 놀이를 하루에 하나씩 알려 준다
function suggestCard(state, today) {
  const { id, text } = suggestGame(state, today, { hasVoice: hasEnglishVoice(), hasMic: canListen() }), g = GAMES[id];
  return h('button', { class: `hl-poster g-${g.group}`, onclick: () => go(`#play/${id}`) },
    h('span', { class: 'hl-mark', html: gameIconSvg(id), 'aria-hidden': 'true' }),
    h('span', { class: 'hl-art', html: gameIconSvg(id) }),
    h('span', { class: 'grow' }, h('small', {}, '오늘의 추천 놀이'), h('b', {}, g.name), h('small', {}, text)),
    h('span', { class: 'hm-play', html: PLAY.replace('#e8771a', 'currentColor'), 'aria-hidden': 'true' }));
}
// 영어 음성은 늦게 준비되기도 한다: 준비되면 추천을 다시 골라 하루 내내 같은 놀이가 보이게
let onVoice = null;
onVoicesReady(() => onVoice?.());

// 역할극에서 틀렸던 대사 중 오늘 다시 말해 볼 것
function againCard(state, today) {
  const lines = canListen() ? dueLines(state, today) : [];
  if (!lines.length) return null;
  return h('button', { class: 'home-panel home-map hm-slim g-speak', onclick: () => go('#play/RP?again=1') },
    h('span', { class: 'home-medal', html: gameIconSvg('RP') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, '오늘 다시 말해 볼 문장'), h('small', {}, `${lines.length}개`)),
      h('small', {}, `“${lines[0].say}” 영어로 뭐였지?`)));
}

// 오늘 복습(간격 반복): 잊어버리기 직전인 단어. 다 했으면 다음 복습 날
function dueCard(state, today) {
  const sum = dueSummary(state, app.basicIndex, today);
  if (!sum.total) return null;
  const all = sum.due.length, n = Math.min(all, reviewPlan(state, app.basicIndex, today).due); // 밀린 것이 많아도 오늘 몫만
  const when = d => { const k = daysBetween(today, d); return k === 1 ? '내일' : k === 2 ? '모레' : `${k}일 뒤`; };
  return h('button', { class: `home-panel home-map hm-slim home-due${n ? ' hot' : ''}`, onclick: () => (all ? go('#play/due') : go('#games')) },
    h('span', { class: 'home-medal', html: iconSvg(n ? 'clock' : 'star') }),
    h('span', { class: 'grow' },
      h('span', { class: 'home-map-row' }, h('b', {}, n ? '오늘 복습' : '오늘 복습 끝!'), h('small', {}, n ? `${n}개`  : `${sum.total}개 기억 중`)),
      h('small', { class: 'hm-one' }, n ? `잊어버리기 직전! ${sum.due.slice(0, 3).map(w => w.en).join(', ')}${n > 3 ? ' …' : ''}` : all ? `더 하고 싶으면 ${all}개 남았어` : sum.next ? `다음 복습: ${when(sum.next)} ${sum.nextCount}개` : '')));
}

// 모아 보는 곳: 단어 도감, 오답 노트(틀린 문장이 있을 때만)
function shelf(state) {
  const dex = buildDex(state, app.basicIndex), wrong = wrongNoteCount(state);
  const tile = (hash, name, icon, text) => h('button', { class: 'home-panel hm-tile', onclick: () => go(hash) },
    h('span', { class: 'home-medal', html: iconSvg(icon) }), h('span', { class: 'hm-text' }, h('b', {}, name), h('small', {}, text)));
  return h('div', { class: 'hm-shelf' },
    tile('#dex', '단어 도감', 'trophy', dex.ready.length ? `완성 묶음 ${dex.ready.length}개!` : `카드 ${dex.got}장`),
    wrong ? tile('#notes', '오답 노트', 'book', `다시 볼 ${wrong}문장`) : null);
}

// 오늘의 미션 3개: 누르면 그 미션을 할 수 있는 곳으로 간다
function missionCard({ list, left, chest }) {
  if (chest) return h('div', { class: 'home-panel home-missions met' }, h('b', {}, '오늘의 미션 끝!'), h('small', {}, '내일 새로운 미션 3개가 기다려'));
  return h('div', { class: 'home-panel home-missions' },
    h('span', { class: 'home-map-row' }, h('b', {}, '오늘의 미션'), h('small', {}, `다 하면 보물상자 🎁 ${list.length - left} / ${list.length}`)),
    list.map(m => h('button', { class: `home-mission${m.done ? ' done' : ''}`, disabled: m.done, onclick: () => go(m.go) },
      h('span', { class: 'home-mission-ic', 'aria-hidden': 'true' }, m.done ? '✔' : m.icon),
      h('span', { class: 'grow' }, m.text),
      h('span', { class: 'n' }, m.done ? '완료' : m.target > 1 ? `${m.n} / ${m.target}` : `⭐ ${MISSION_STARS}`))));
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

// 오늘의 모험: 얼마나 했는지 고리로 보여 주고, 바로 시작하는 큰 단추
function goalCard(prog) {
  const pct = Math.round(Math.min(1, prog.ratio) * 100);
  const next = prog.met ? '더 놀아 볼까?' : prog.dueLeft ? '복습부터 차근차근' : '오늘의 단어 만나러 가기';
  return h('div', { class: `home-panel home-goal hl-main${prog.met ? ' met' : ''}` },
    h('div', { class: 'hl-main-top' },
      h('div', { class: 'hl-ring', role: 'img', 'aria-label': `오늘 목표 ${pct}퍼센트` },
        h('span', { html: `<svg viewBox="0 0 80 80"><circle class="bg" cx="40" cy="40" r="35"/>${pct ? `<circle class="fg" cx="40" cy="40" r="35" pathLength="100" stroke-dashoffset="${100 - pct}"/>` : ''}</svg>` }),
        h('span', {}, `${pct}%`)),
      h('div', { class: 'hl-main-text' }, h('b', {}, prog.met ? '오늘 목표 달성!' : '오늘의 모험'),
        h('div', { class: 'hm-goals' }, prog.parts.map(p => h('div', { class: 'hm-goal' },
          h('span', { class: 'hm-goal-top' }, h('span', {}, p.label), h('span', { class: 'n' }, `${p.done}/${p.target}`)),
          h('span', { class: 'home-track' }, h('i', { style: { width: `${p.target ? Math.min(100, p.done / p.target * 100) : 100}%` } }))))),
        prog.eased ? h('small', { class: 'home-goal-tip' }, prog.parts[0].target ? '복습이 많아서 새 단어를 줄였어' : '복습이 많아서 새 단어는 쉬어') : null)),
    h('button', { class: 'home-start', onclick: () => go('#play/quick') },
      h('span', { class: 'hl-go', html: PLAY, 'aria-hidden': 'true' }), h('span', { class: 'hl-start-text' }, '바로 시작', h('small', {}, next))));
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
  if (!placementDone(state) && state.settings.activeListId === 'basic') note(`<span class="home-medal">${iconSvg('star')}</span>`, '내 단어 수준 찾기 (2분)', () => go('#placement'));
  // 오늘 공부했고 백업할 때가 됐으면 한 번 눌러 저장
  if (backupPromptDue(state, today)) note(`<span class="home-medal">${iconSvg('book')}</span>`, '오늘 기록 저장하기', async () => { if (await saveBackupFile()) go('#home', { replace: true }); });
  if (ev.doubleXp) note(`<span class="home-medal">${iconSvg('bolt')}</span>`, '오늘은 경험치 2배!');

  let suggest = suggestCard(state, today);
  onVoice = () => { const next = suggestCard(state, today); suggest.replaceWith(next); suggest = next; };

  // 캐릭터는 돌아다니고, 누르면 동작을 한다. 꾸미기는 옆 단추로
  const say = h('div', { class: 'home-say', 'aria-live': 'polite' }, bubbleText(state, today, prog, ev));
  const hero = h('div', { class: 'home-hero hl-hero' }, say);
  // 왼쪽 끝부터 꾸미기 단추 앞까지 돌아다닌다
  const cat = liveCat({ art: avatarOf(state, 144), hero, say, sea: scene === 1, room: () => { const side = Math.max(0, (hero.clientWidth - 144) / 2); return [-side + 4, Math.max(0, side - 46)]; } });
  hero.append(cat.el, h('button', { class: 'hl-dress', onclick: () => go('#avatar') }, h('span', { html: iconSvg('shirt'), style: { display: 'flex' } }), '꾸미기'));

  const page = scenePage(scene, 1000,
    h('div', { class: 'home-bar' },
      h('span', { class: 'home-stat' }, h('span', { html: FLAME, 'aria-hidden': 'true' }), `${currentStreak(state, today)}일`,
        h('button', { class: 'home-shield', 'aria-label': `연속 출석 보호권 ${state.stats.shields}개`, onclick: () => toast(`보호권 ${state.stats.shields}개! 하루 빠져도 연속 출석을 지켜 줘. 7일 연속마다 1개씩, ${SHIELD_MAX}개까지 모을 수 있어`, 4000) }, h('span', { html: SHIELD }), state.stats.shields)),
      h('span', { class: 'home-stat' }, h('span', { class: 'home-star', html: iconSvg('star'), 'aria-hidden': 'true' }), availableStars(state)),
      h('span', { class: 'home-stat grow' }, `Lv.${lv.level}`, h('span', { class: 'home-xp', role: 'img', 'aria-label': `다음 레벨까지 ${lv.need - lv.into} XP` }, h('i', { style: { width: `${Math.min(100, lv.into / lv.need * 100)}%` } }))),
      h('button', { class: `home-gear${backupDue(state, today) ? ' dot-alert' : ''}`, 'aria-label': '관리자', onclick: () => go('#admin/home'), html: GEAR })),
    hero,
    h('div', { class: 'hm-stack' },
      goalCard(prog),
      suggest,
      againCard(state, today),
      notes,
      missionCard(missions),
      dueCard(state, today),
      shelf(state),
      mapsPanel(state, map, zone),
      h('div', { class: 'home-panel home-games hm-games' },
        h('div', { class: 'home-grid' }, GROUPS.map(g => h('button', { class: `home-group g-${g.id}`, onclick: () => go(`#games?group=${g.id}`) }, h('span', { class: 'home-medal', html: iconSvg(GROUP_ICON[g.id]) }), g.name))),
        h('button', { class: 'home-all', onclick: () => go('#games') }, '모든 게임 보기'))));
  page.classList.add('hl');
  if (!entered) page.classList.add('enter');
  entered = true;
  page.querySelectorAll('.hm-stack > *').forEach((x, i) => x.style.setProperty('--i', Math.min(i, 7)));
  page.querySelector('.home-bg').after(liveSky(scene));
  el.append(page);
  const stopLive = liveScroll(page, hero);
  // 켜 둔 채 자정이 지나면 새 날짜로 다시 그린다(오늘의 목표·연속 출석·주말 보스)
  const stopDayWatch = watchDayChange(today, () => go('#home', { replace: true }));
  return () => { onVoice = null; stopLive(); cat.stop(); stopDayWatch(); clearFx(); };
}

// 날짜가 바뀌었는지 1분마다, 그리고 화면으로 돌아올 때 확인한다. 반환: 정리 함수
export function watchDayChange(today, onChange, now = () => app.today()) {
  const check = () => { if (document.visibilityState !== 'hidden' && now() !== today) onChange(); };
  const id = setInterval(check, 60000);
  document.addEventListener('visibilitychange', check);
  window.addEventListener('focus', check);
  return () => { clearInterval(id); document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check); };
}
