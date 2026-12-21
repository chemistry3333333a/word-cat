// 수준 진단 화면: 단어 뜻 고르기(모르면 '몰라요') → 시작 단계를 정하고 맞힌 단어는 넘긴다
import { app } from '../../app.js';
import { h, confirmDialog } from '../dom.js';
import { go } from '../router.js';
import { createPlacement, applyPlacement, BLOCK } from '../../core/placement.js';
import { STAGES, STAGE_NAMES } from '../../core/words.js';
import { speakBtn, topBar } from '../../games/kit.js';
import { speak, stopSpeaking, hasEnglishVoice } from '../tts.js';
import { sfx } from '../sfx.js';
import { partyOverlay, medalArt, avatarOf } from '../cheers.js';
import { currentScene, sceneBackdrop } from '../scene.js';

export function placementScreen(el, params, query = {}) {
  const back = query.from === 'admin' ? '#admin/lists' : '#home';
  const { scene } = currentScene();
  const holder = h('div', { class: 'screen play g-learn' });
  el.append(sceneBackdrop(scene), holder);
  let alive = true, test = null, count = 0;
  const ctx = {
    hasVoice: hasEnglishVoice(), speak, stopSpeaking,
    quit: async () => { if (await confirmDialog('진단을 그만할까? 지금까지 푼 건 저장되지 않아.', { ok: '그만하기', cancel: '계속하기' })) go(back, { replace: true }); },
  };

  // 시작 안내
  holder.append(h('div', { class: 'game' }, h('div', { class: 'qz-body' },
    h('div', { class: 'qz-prompt pl-intro' },
      h('div', { class: 'pl-cat' }, avatarOf(app.state, 96)),
      h('h2', {}, '내 단어 수준 찾기'),
      h('p', {}, '단어 뜻을 몇 개 골라 보면, 너한테 딱 맞는 단계부터 시작할게!'),
      h('p', { class: 'muted' }, `2~3분이면 끝나. 모르는 단어는 찍지 말고 ‘몰라요’를 눌러 줘. 맞힌 단어는 다시 안 배워도 돼.`)),
    h('button', { class: 'btn btn-primary', onclick: begin }, '시작하기'),
    h('button', { class: 'btn', onclick: () => go(back, { replace: true }) }, '다음에 할래'))));

  function begin() {
    test = createPlacement(app.basicIndex);
    holder.replaceChildren();
    const bar = topBar(ctx, { right: '' });
    const body = h('div', { class: 'qz-body' });
    holder.append(h('div', { class: 'game' }, bar.el, body));
    const ask = () => {
      if (!alive) return;
      const q = test.next();
      if (!q) return finish();
      count += 1;
      // 진행 바: 지금 단계가 높을수록 오른쪽(대략)
      bar.setProgress(Math.min(0.95, count / (BLOCK * 3)));
      bar.setRight(`${STAGE_NAMES[q.stage]} 단어`);
      let locked = false;
      const pick = (text, btn) => {
        if (locked) return;
        locked = true;
        const ok = test.answer(text);
        sfx.play(ok ? 'ok' : 'tap');
        btn?.classList.add(ok ? 'is-ok' : 'is-bad');
        setTimeout(ask, ok ? 350 : 500);
      };
      const buttons = q.options.map(t => { const b = h('button', { class: 'btn', onclick: () => pick(t, b) }, t); return b; });
      body.replaceChildren(
        h('div', { class: 'qz-prompt' }, h('div', { class: 'q-sub' }, '이 단어의 뜻은?'),
          h('div', { class: 'qz-row' }, h('div', { class: 'q-word' }, q.word.en), speakBtn(ctx, q.word.en))),
        h('div', { class: 'choices' }, buttons),
        h('button', { class: 'btn pl-skip', onclick: () => pick(null) }, '몰라요 🤔'));
    };
    ask();
  }

  function finish() {
    const r = applyPlacement(app.state, { stage: test.stage, asked: test.asked }, app.today());
    app.save();
    sfx.play('win');
    const lower = STAGES.slice(0, STAGES.indexOf(r.stage)).map(s => STAGE_NAMES[s]);
    partyOverlay({
      art: medalArt({ icon: 'book' }),
      title: `${r.name} 단어부터 시작할게!`,
      text: `${lower.length ? `${lower.join('·')} 단어는 건너뛰고, ` : ''}맞힌 단어 ${r.skipped}개는 아는 단어로 넘겼어. 일주일 뒤에 잘 기억하는지 한 번 볼게냥!`,
      onClose: () => go(back, { replace: true }),
    });
  }

  return () => { alive = false; stopSpeaking(); };
}
