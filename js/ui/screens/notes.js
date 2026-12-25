// 오답 노트: 문법·상황 말하기에서 틀린 문장을 모아 보고, 듣고, 소리 내어 읽어 녹음하고, 틀린 것만 다시 푼다
import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { wrongNotes, wrongNoteCount } from '../../core/notes.js';
import { dueLines } from '../../core/scenes.js';
import { hasEnglishVoice, speak, stopSpeaking } from '../tts.js';
import { readAloud, canRecord, stopReadAloud } from '../read-aloud.js';
import { avatarOf } from '../cheers.js';
import { currentScene, scenePage } from '../scene.js';
import { gameIconSvg } from '../map-art.js';

// 문장에서 정답 말을 굵게
function sentence(x) {
  if (!x.answer || x.before === undefined) return h('b', {}, x.ex);
  const word = x.first ? x.ex.slice(0, x.answer.length) : x.answer;
  return h('b', {}, x.before, h('mark', { class: 'nt-word' }, word), x.after);
}

export function notesScreen(el) {
  const { state } = app;
  const { scene } = currentScene();
  const groups = wrongNotes(state);
  const total = wrongNoteCount(state);
  const voice = hasEnglishVoice();
  const mic = canRecord();

  const row = x => h('div', { class: 'nt-item' },
    x.situation ? h('small', { class: 'muted' }, `상황: ${x.situation}`) : null,
    h(voice ? 'button' : 'div', { class: 'nt-ex', onclick: voice ? () => speak(x.ex) : null, 'aria-label': voice ? `${x.ex} 듣기` : null }, sentence(x)),
    h('span', { class: 'muted' }, x.exKo),
    x.meaning ? h('small', { class: 'nt-meaning' }, x.answer ? `${x.answer} = ${x.meaning}` : x.meaning) : null,
    readAloud(x.ex)?.el || null);

  // 회화 역할극은 오늘 다시 말할 대사가 있으면 그것부터
  const again = dueLines(state, app.today(), 1).length > 0;
  const act = g => (g.notes ? ['notes=1&', '틀린 문장 다시 풀기'] : g.id === 'scene' && again ? ['again=1&', '놓친 대사 다시 말하기'] : ['', `${g.label} 다시 하기`]);

  const section = g => h('section', { class: 'home-panel gl-panel g-quiz gm-panel' },
    h('div', { class: 'gl-head' },
      h('span', { class: 'gm-medal home-medal', html: gameIconSvg(g.game) }),
      h('h3', { class: 'grow' }, g.label), h('small', { class: 'gm-count' }, `${g.items.length}문장`)),
    h('div', { class: 'nt-list' }, g.items.map(row)),
    h('div', { class: 'gm-acts' },
      h('button', { class: 'btn btn-primary', onclick: () => go(`#play/${g.game}?${act(g)[0]}from=notes`) }, act(g)[1])));

  el.append(scenePage(scene, 2600,
    h('div', { class: 'home-bar gl-bar' },
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'gl-title grow' }, h('h2', {}, '오답 노트'), h('small', {}, total ? `${total}문장` : '깨끗해!'))),
    h('div', { class: 'home-hero' },
      h('div', { class: 'home-say' }, total ? '다시 맞히면 노트에서 사라져. 같이 지워 보자냥!' : '틀린 문장이 하나도 없어! 최고다냥 🎉'),
      h('button', { class: `home-cat${scene === 1 ? ' sea' : ''}`, 'aria-label': '내 캐릭터 꾸미기', onclick: () => go('#avatar') }, avatarOf(state, 132))),
    total ? h('div', { class: 'home-panel gm-help' }, [voice && '문장을 누르면 읽어 줘.', mic && '🎙️ 녹음하면 원어민 목소리와 내 목소리를 번갈아 들려줘.'].filter(Boolean).join(' ') || '틀린 문장을 다시 풀어 봐.') : null,
    groups.map(section)));
  return () => { stopSpeaking(); stopReadAloud(el); };
}
