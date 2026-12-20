// 문법 지도: 조동사·의문사·전치사의 뜻마다 별(0~3)을 보여 주고, 누르면 설명과 예문 카드. 묶음마다 퀴즈·문장 만들기 바로가기
import { app } from '../../app.js';
import { h } from '../dom.js';
import { go } from '../router.js';
import { GRAMMAR_SETS, grammarBossWins, BOSS_QUESTIONS, BOSS_HEARTS } from '../../core/grammar-sets.js';
import { hasEnglishVoice, speak, stopSpeaking } from '../tts.js';
import { avatarOf } from '../cheers.js';
import { readAloud, canRecord, stopReadAloud } from '../read-aloud.js';
import { currentScene, scenePage } from '../scene.js';
import { iconSvg, gameIconSvg } from '../map-art.js';

const starRow = n => h('span', { class: 'gm-stars', role: 'img', 'aria-label': `별 ${n}개` },
  [0, 1, 2].map(i => h('span', { class: i < n ? 'on' : '', html: iconSvg('star') })));

// 문법 지도 요약(홈 카드): 모은 별, 다음에 볼 뜻
export function grammarSummary(state) {
  const sets = GRAMMAR_SETS.map(g => ({ ...g, topics: g.set.mastery(state) }));
  const all = sets.flatMap(g => g.topics.map(t => ({ ...t, label: g.set.label })));
  return {
    sets,
    stars: all.reduce((n, t) => n + t.stars, 0),
    max: all.length * 3,
    next: all.find(t => !t.tried) || all.find(t => t.stars < 3) || null,
  };
}

export function grammarScreen(el) {
  const { state } = app;
  const { scene } = currentScene();
  const sum = grammarSummary(state);
  const voice = hasEnglishVoice();

  function openTopic(set, t) {
    const close = () => { stopSpeaking(); stopReadAloud(back); back.remove(); };
    const back = h('div', { class: 'modal-back', onclick: e => { if (e.target === back) close(); } },
      h('div', { class: 'modal gm-card', role: 'dialog', 'aria-label': t.meaning },
        h('small', { class: 'muted' }, set.set.label),
        h('h3', {}, t.words.join(' / ')),
        h('div', { class: 'lc-meaning' }, t.meaning),
        h('p', {}, t.tip),
        h('div', { class: 'gm-exs' }, t.examples.map(x => h('div', { class: 'gm-ex-wrap' },
          h(voice ? 'button' : 'div', { class: 'gm-ex', onclick: voice ? () => speak(x.ex) : null }, h('b', {}, x.ex), h('span', { class: 'muted' }, x.exKo)),
          readAloud(x.ex)?.el || null))),
        h('small', { class: 'muted' }, [voice && '문장을 누르면 읽어 줘.', canRecord() && '🎙️ 녹음해서 내 발음과 비교해 봐.'].filter(Boolean).join(' ')),
        h('div', { class: 'gm-acts' },
          h('button', { class: 'btn', onclick: () => { close(); go(`#play/${set.build}?from=grammar`); } }, '문장 만들기'),
          h('button', { class: 'btn btn-primary', onclick: () => { close(); go(`#play/${set.quiz}?from=grammar`); } }, '퀴즈 풀기'))));
    document.body.append(back);
  }

  const section = g => {
    const got = g.topics.reduce((n, t) => n + t.stars, 0);
    return h('section', { class: 'home-panel gl-panel g-quiz gm-panel' },
      h('div', { class: 'gl-head' },
        h('span', { class: 'gm-medal home-medal', html: gameIconSvg(g.quiz) }),
        h('h3', { class: 'grow' }, g.set.label), h('small', { class: 'gm-count' }, `★ ${got} / ${g.topics.length * 3}`)),
      h('div', { class: 'gm-list' }, g.topics.map(t => h('button', { class: `gm-row${t.tried ? '' : ' new'}`, onclick: () => openTopic(g, t) },
        h('span', { class: 'gm-text grow' }, h('b', {}, t.words.join(' / ')), h('small', {}, t.meaning)),
        t.tried ? starRow(t.stars) : h('span', { class: 'gm-new' }, 'NEW')))),
      h('div', { class: 'gm-acts' },
        h('button', { class: 'btn', onclick: () => go(`#play/${g.build}?from=grammar`) }, '문장 만들기'),
        h('button', { class: 'btn btn-primary', onclick: () => go(`#play/${g.quiz}?from=grammar`) }, '퀴즈 풀기')),
      bossButton(g));
  };

  // 묶음 보스: 뜻을 섞은 10문제, 하트 3개. 이긴 횟수만큼 왕관
  const bossButton = g => {
    const wins = grammarBossWins(app.state, g.boss);
    return h('button', { class: 'gm-boss', onclick: () => go(`#play/${g.boss}?from=grammar`) },
      h('span', { class: 'gm-boss-ic' }, wins ? '👑' : '🐲'),
      h('span', { class: 'grow' }, h('b', {}, `${g.set.label} 보스전`), h('small', {}, `여러 뜻을 섞은 ${BOSS_QUESTIONS}문제 · 하트 ${BOSS_HEARTS}개`)),
      h('small', { class: 'gm-boss-win' }, wins ? `${wins}번 이김` : '도전!'));
  };

  el.append(scenePage(scene, 2600,
    h('div', { class: 'home-bar gl-bar' },
      h('button', { class: 'map-back', 'aria-label': '홈으로', onclick: () => go('#home') }, '←'),
      h('div', { class: 'gl-title grow' }, h('h2', {}, '문법 지도'), h('small', {}, `별 ${sum.stars} / ${sum.max}`))),
    h('div', { class: 'home-hero' },
      h('div', { class: 'home-say' }, sum.next ? `다음엔 ‘${sum.next.words[0]}’ 어때?` : '문법 별을 모두 모았어! 🎉'),
      h('button', { class: `home-cat${scene === 1 ? ' sea' : ''}`, 'aria-label': '내 캐릭터 꾸미기', onclick: () => go('#avatar') }, avatarOf(state, 132))),
    h('div', { class: 'home-panel gm-help' }, '뜻을 누르면 설명과 예문이 나와. 문제를 맞힐수록 별이 생겨!'),
    sum.sets.map(section)));
  return () => { stopSpeaking(); stopReadAloud(); document.querySelectorAll('.modal-back').forEach(x => x.remove()); };
}
