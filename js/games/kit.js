// 게임 공통 UI 도구
//
// 게임 모듈 계약:
//   export default { id: 'A', mount(el, round, ctx, done) { ...; return cleanup } }
//   round = { gameId, words: Word[], pool: Word[], timeLimit: null|60|90, today }
//   ctx   = { speak(text, {rate}), say(text) — 자동 읽기(설정 따름), stopSpeaking(), listen({onStart, onPartial}) — 음성 인식, leave(msg) — 기록 없이 나가기, sfx: {play(name), vibrate(ms)}, hasVoice: boolean, rng: () => number, quit() }
//   done(result) — result = { gameId, answers:[{key, correct, kind:'answer'|'known'|'confused'|'fav', hint?}], seconds, score?, bossWin? }
//   mount은 정리 함수(타이머·rAF·이벤트 해제)를 돌려준다.
import { h, confirmDialog } from '../ui/dom.js';
import { readAloud, stopReadAloud } from '../ui/read-aloud.js';

// 상단 바: ✕(그만하기) + 진행 바 + 오른쪽 텍스트
export function topBar(ctx, { right = '' } = {}) {
  const fill = h('i', { style: { width: '0%' } });
  const rightEl = h('span', { class: 'stat' }, right);
  const el = h('div', { class: 'topbar' },
    h('button', { class: 'back', 'aria-label': '그만하기', onclick: () => ctx.quit() }, '✕'),
    h('div', { class: 'bar grow' }, fill),
    rightEl);
  return {
    el,
    setProgress(ratio) { fill.style.width = `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%`; },
    setRight(text) { rightEl.textContent = text; },
  };
}

// 🔊 버튼 (음성 없으면 null)
export function speakBtn(ctx, text, opts) {
  if (!ctx.hasVoice) return null;
  return h('button', { class: 'speak-btn', 'aria-label': '발음 듣기', onclick: e => { e.stopPropagation(); ctx.speak(text, opts); } }, '🔊');
}

// 아래에서 올라오는 정답/오답 띠. 다음으로 넘어갈 때 resolve.
// wait: 틀렸을 때 '다음'을 눌러야 넘어간다(문장처럼 천천히 살펴볼 답). 시간 제한이 있는 판에서는 쓰지 않는다
// cat: 냥이가 덧붙이는 한마디(틀린 답에 맞춘 설명 등)
export function feedback(ctx, correct, correctText = '', { ms, cat = '', wait = false } = {}) {
  const hold = wait && !correct;
  ctx.sfx.play(correct ? 'ok' : 'bad');
  if (!correct) ctx.sfx.vibrate(80);
  const el = h('div', { class: `feedback ${correct ? 'ok' : 'bad'}` },
    correct ? pick(['정답! 👍', '좋아! ✨', '맞았어! 🎉', '최고야! 😺']) : '아쉬워! 😿',
    !correct && correctText ? h('small', {}, `정답: ${correctText}`) : null,
    cat ? h('div', { class: 'fb-cat' }, ctx.avatar?.() || null, h('span', {}, cat)) : null,
    hold ? h('button', { class: 'btn btn-primary fb-next', onclick: () => finish() }, '다음') : null);
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add('show'));
  let finish;
  return new Promise(resolve => {
    let doneFlag = false;
    finish = () => {
      if (doneFlag) return;
      doneFlag = true;
      el.classList.remove('show');
      setTimeout(() => el.remove(), 200);
      resolve();
    };
    if (hold) return;
    el.addEventListener('click', finish);
    setTimeout(finish, ms ?? (correct ? 700 : 1500));
  });
}

const pick = a => a[Math.floor(Math.random() * a.length)];

// 카드 스와이프(좌/우/위). 임계 80px. 반환: 정리 함수
export function swipeable(card, { onLeft, onRight, onUp }) {
  let sx = 0, sy = 0, dx = 0, dy = 0, active = false;
  const down = e => {
    if (e.target.closest('button')) return; // 카드 안 🔊 버튼은 스와이프로 잡지 않는다
    active = true; sx = e.clientX; sy = e.clientY; dx = dy = 0; card.classList.add('dragging'); card.setPointerCapture?.(e.pointerId); };
  const move = e => {
    if (!active) return;
    dx = e.clientX - sx; dy = e.clientY - sy;
    card.style.transform = `translate(${dx}px, ${Math.min(dy, 0)}px) rotate(${dx / 15}deg)`;
  };
  const fly = (x, y, cb) => { card.style.transform = `translate(${x}px, ${y}px) rotate(${x / 15}deg)`; setTimeout(cb, 180); };
  const up = () => {
    if (!active) return;
    active = false;
    card.classList.remove('dragging');
    if (dx > 80 && onRight) fly(500, 0, onRight);
    else if (dx < -80 && onLeft) fly(-500, 0, onLeft);
    else if (dy < -80 && onUp && Math.abs(dx) < 60) fly(0, -600, onUp);
    else card.style.transform = '';
  };
  card.addEventListener('pointerdown', down);
  card.addEventListener('pointermove', move);
  card.addEventListener('pointerup', up);
  card.addEventListener('pointercancel', up);
  return () => {
    card.removeEventListener('pointerdown', down);
    card.removeEventListener('pointermove', move);
    card.removeEventListener('pointerup', up);
    card.removeEventListener('pointercancel', up);
  };
}

// 카드를 코드로 날려 보내기(버튼용)
export function flyCard(card, dir, cb) {
  const x = dir === 'left' ? -500 : dir === 'right' ? 500 : 0;
  const y = dir === 'up' ? -600 : 0;
  card.style.transform = `translate(${x}px, ${y}px) rotate(${x / 15}deg)`;
  setTimeout(cb, 180);
}

// 초 단위 카운트다운. onTick(남은초), onEnd()
export function timer(seconds, onTick, onEnd) {
  let left = seconds;
  onTick(left);
  const id = setInterval(() => {
    left -= 1;
    onTick(left);
    if (left <= 0) { clearInterval(id); onEnd(); }
  }, 1000);
  return { stop: () => clearInterval(id), left: () => left };
}

// 답 기록기
export function recorder(gameId) {
  const start = Date.now();
  const answers = [];
  return {
    answers,
    answer(key, correct, extra = {}) { answers.push({ key, correct, kind: 'answer', ...extra }); },
    mark(key, kind) { answers.push({ key, correct: true, kind }); },
    result(extra = {}) { return { gameId, answers, seconds: Math.round((Date.now() - start) / 1000), ...extra }; },
  };
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

export { h, confirmDialog };

// 예문에서 표제어를 강조한 노드 배열 (듣기 게임 공통)
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function highlightWord(ex, en) {
  const first = en.trim().split(' ')[0];
  const parts = ex.split(new RegExp(`\\b(${escRe(first)}\\w*)\\b`, 'i'));
  return parts.map((p, i) => (i % 2 ? h('b', { class: 'ls-hl' }, p) : p));
}

// 큰 🔊 + 🐢 천천히 (듣기 게임 공통). 반환: { el, tools }
export function listenControls(ctx, text) {
  const play = rate => ctx.speak(text, { rate });
  return {
    play,
    big: h('button', { class: 'ls-play', 'aria-label': '다시 듣기', onclick: () => play(0.9) }, '🔊'),
    slow: h('button', { class: 'btn btn-small', onclick: () => play(0.6) }, '🐢 천천히'),
  };
}

// 문법 배우기 카드: 처음 보는 뜻이면 문제 앞에 짧은 설명과 예문을 보여 준다. '알겠어'를 누르면 resolve
//   w = { meaning, tip, intro: { word, before, after, ex, exKo } }
export function learnCard(body, ctx, w) {
  const { word, before, after, ex, exKo } = w.intro;
  return new Promise(resolve => {
    body.replaceChildren(h('div', { class: 'qz-prompt lc-card' },
      h('div', { class: 'q-sub' }, '처음 보는 뜻이야! 먼저 알아보자 📘'),
      h('div', { class: 'lc-word' }, word),
      h('div', { class: 'lc-meaning' }, w.meaning),
      h('div', { class: 'lc-tip' }, w.tip),
      h('div', { class: 'lc-ex' }, h('div', { class: 'qz-row' }, h('div', {}, before, h('b', {}, word), after), speakBtn(ctx, ex)), h('div', { class: 'qz-exko' }, exKo), readAloud(ex)?.el || null)),
    h('button', { class: 'btn btn-primary lc-go', onclick: () => { stopReadAloud(body); resolve(); } }, '알겠어! 문제 풀기'));
    ctx.say(ex);
  });
}
