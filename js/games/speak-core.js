// 말하기 공통 화면 — 문제를 보고 🎤를 눌러 문장을 말한다
//   repeat: 들은 문장 따라 말하기, blank: 빈칸을 채워 말하기, build: 우리말과 섞인 조각으로 문장 만들어 말하기, talk: 상황에 맞게 말하기(정답 여러 개), scene: 우리말 대사를 영어로 말하며 대화하기(정답 여러 개)
// 문장마다 기회는 두 번. 못 알아들은 것(소리 없음·인터넷·마이크)은 기회를 쓰지 않는다.
// 아직 틀리지 않았으면 기록 없이 넘길 수 있고, 한 번 틀린 뒤에 넘기면 오답이다.
import { h, topBar, feedback, recorder, highlightWord, listenControls } from './kit.js';
import { sentenceTokens, buildTiles, decoyWords, blankSentence } from '../core/choices.js';
import { bestAttempt, bestAnswer, bestPhrase } from '../core/speech.js';

const TRIES = 2;
const ASK = { repeat: '잘 듣고 똑같이 말해 봐!', blank: '빈칸을 채워서 문장 전체를 말해 봐!', build: '알맞은 조각만 골라 문장을 말해 봐!', talk: '이럴 때 뭐라고 말할까?', scene: '내 대사를 영어로 말해 봐!' };
const TROUBLE = {
  silent: '소리가 안 들렸어. 조금 더 크게 말해 볼래?',
  denied: '마이크를 쓸 수 없어. 주소창 옆 설정에서 마이크를 허용해 줘',
  network: '인터넷이 연결되어야 말하기를 할 수 있어',
  error: '잘 못 들었어. 다시 눌러 볼래?',
};

export function makeSpeakGame({ id, mode }) {
  return {
    id,
    mount(el, round, ctx, done) {
      const rec = recorder(id);
      const words = round.words;
      const n = words.length;
      let i = 0, alive = true, ear = null;
      const timers = [];
      const later = (fn, ms) => timers.push(setTimeout(() => alive && fn(), ms));
      const bar = topBar(ctx, { right: `1/${n}` });
      const body = h('div', { class: 'qz-body' });
      el.append(bar.el, body);

      function next() {
        i += 1;
        show();
      }

      function show() {
        if (!alive) return;
        if (i >= n) {
          bar.setProgress(1);
          if (rec.answers.length) done(rec.result());
          else ctx.leave('괜찮아! 말할 수 있을 때 다시 하자');
          return;
        }
        bar.setProgress(i / n);
        bar.setRight(`${i + 1}/${n}`);
        const w = words[i];
        let left = TRIES, peeked = false, locked = false;

        const note = h('div', { class: 'sp-note', role: 'status' }, '마이크를 누르고 말해 봐');
        const heardEl = h('div', { class: 'sp-heard' });
        const mic = h('button', { class: 'sp-mic', 'aria-label': '말하기', onclick: listen }, '🎤');
        const skip = h('button', { class: 'btn btn-small', onclick: giveUp }, '지금은 말하기 어려워');
        const { el: question, reveal } = questions[mode](w, () => { peeked = true; });
        body.replaceChildren(h('div', { class: 'q-sub' }, w.again ? '지난번에 놓친 대사야. 다시 말해 봐!' : ASK[mode]), question, heardEl, h('div', { class: 'sp-talk' }, mic, note, skip));

        async function listen() {
          if (locked || !alive) return;
          if (ear) { ear.stop(); return; }
          ctx.stopSpeaking();
          heardEl.replaceChildren();
          note.textContent = '잠깐만…';
          const mine = ear = ctx.listen({
            onStart() { if (alive && ear === mine) { mic.classList.add('on'); note.textContent = '듣고 있어! 지금 말해 봐'; } },
            onPartial(t) { if (alive && ear === mine) heardEl.textContent = t; },
          });
          const r = await mine.result;
          if (!alive || ear !== mine) return;
          ear = null;
          mic.classList.remove('on');
          if (r.status !== 'ok') {
            heardEl.replaceChildren();
            note.textContent = TROUBLE[r.status] || TROUBLE.error;
            return;
          }
          judge(mode === 'scene' ? bestPhrase(r.texts, w.answers) : mode === 'talk' ? bestAnswer(r.texts, w.answers) : bestAttempt(r.texts, w.ex, w.en, { strict: mode === 'build' }));
        }

        function judge(got) {
          if (got.ok) { finish(true, got); return; }
          left -= 1;
          if (!left) { finish(false, got); return; }
          ctx.sfx.play('bad');
          // 정답을 알려 주지 않고 어디가 맞았는지만: 조건 말하기는 들은 말에, 나머지는 문장 자리에 표시
          heardEl.replaceChildren(...marks(mode === 'build' ? got.heard : got.words.map(x => ({ ...x, text: x.ok ? x.text : '____' }))));
          if (mode === 'talk' && got.words.some(x => x.key && !x.ok)) { note.textContent = `‘${w.frame}’을 넣어서 한 번 더!`; return; }
          note.textContent = got.heard.length && got.heard.every(x => x.ok) ? '빠진 단어가 있어. 한 번 더!' : '아깝다! 한 번 더 말해 볼까?';
        }

        function giveUp() {
          if (locked || !alive) return;
          ear?.abort();
          ear = null;
          if (left < TRIES) { finish(false, null); return; }
          locked = true;
          next();
        }

        async function finish(ok, got) {
          locked = true;
          mic.disabled = skip.disabled = true;
          if (ok) rec.answer(w.key, true, peeked ? { hint: true } : {});
          reveal(ok ? got.ex : '');
          if (got) heardEl.replaceChildren(...marks(got.words)); else heardEl.replaceChildren();
          note.textContent = ok ? '잘 말했어!' : '이렇게 말하면 돼. 잘 들어 봐';
          if (ok) ctx.say(w.ex); else ctx.speak(w.ex);
          // 정답을 다 적어 둘 수는 없다: 틀렸다고 나와도 비슷하게 말했으면 스스로 반만 인정할 수 있다
          let same = false;
          if (mode === 'scene') {
            mic.hidden = skip.hidden = true;
            if (!ok && got) {
              heardEl.replaceChildren(h('div', { class: 'sc-said' }, `내가 한 말: ${got.said}`));
              const btn = h('button', { class: 'btn btn-small sc-same', onclick: () => { same = !same; btn.textContent = same ? '✔ 반만 인정할게' : '내 말도 비슷해!'; btn.setAttribute('aria-pressed', String(same)); } }, '내 말도 비슷해!');
              note.replaceChildren(btn);
            }
          }
          await feedback(ctx, ok, w.ex, { ms: mode === 'scene' ? 3200 : 1800, wait: true });
          if (!alive) return;
          if (!ok) rec.answer(w.key, same, same ? { hint: true } : {});
          next();
        }
      }

      const marks = list => list.flatMap(x => [h('span', { class: x.ok ? 'ok' : 'bad' }, x.text), ' ']);

      // 문제 그림. reveal()은 정답을 보여 준다
      const questions = {
        repeat(w, onPeek) {
          const ctl = listenControls(ctx, w.ex);
          const text = h('div', { class: 'ls-text hidden' }, '👀 글자를 보면 힌트로 기록돼');
          const open = () => { text.replaceChildren(...highlightWord(w.ex, w.en)); text.classList.remove('hidden'); peek.disabled = true; };
          const peek = h('button', { class: 'btn btn-small', onclick: () => { onPeek(); open(); } }, '👀 글자 보기');
          // 듣는 중에 문장을 틀면 그 소리를 받아 적게 되므로 막는다
          const guard = fn => e => { if (ear) { e.stopImmediatePropagation(); return; } fn?.(); };
          [ctl.big, ctl.slow].forEach(b => b.addEventListener('click', guard(), { capture: true }));
          later(() => { if (!ear) ctl.play(0.9); }, 250);
          return { el: h('div', { class: 'qz-prompt ls-prompt' }, ctl.big, h('div', { class: 'row ls-tools' }, ctl.slow, peek), text), reveal: open };
        },
        blank(w) {
          const parts = blankSentence(w.ex, w.en);
          const blank = h('span', { class: 'qz-blank' }, '____');
          return {
            el: h('div', { class: 'sp-ask' }, h('div', { class: 'qz-sentence' }, parts.before, blank, parts.after), h('div', { class: 'qz-exko' }, w.exKo)),
            reveal() { blank.textContent = w.ex.slice(parts.before.length, w.ex.length - parts.after.length); blank.classList.add('ok'); },
          };
        },
        talk(w) {
          const help = h('div', { class: 'lb-pool' }, h('span', { class: 'sp-chip frame' }, w.frame), w.hints.map(t => h('span', { class: 'sp-chip' }, t)));
          return {
            el: h('div', { class: 'sp-ask' }, h('div', { class: 'lb-ko sp-scene' }, h('b', {}, w.name), w.ask), help),
            reveal() {
              help.replaceChildren(h('div', { class: 'ls-text' }, w.ex, h('div', { class: 'ls-word' }, w.exKo)),
                h('div', { class: 'sp-also' }, `이렇게도 말해: ${w.answers.slice(1, 3).map(a => a.ex).join(' / ')}`));
            },
          };
        },
        scene(w, onPeek) {
          const guard = fn => () => { if (!ear) fn(); };
          const ko = h('small', { class: 'rs-ko', hidden: true }, w.theirsKo);
          const mean = h('button', { class: 'btn btn-small', onclick: () => { ko.hidden = false; mean.hidden = true; } }, '뜻 보기');
          const sound = ctx.hasVoice ? [h('button', { class: 'speak-btn', 'aria-label': '다시 듣기', onclick: guard(() => ctx.speak(w.theirs)) }, '🔊'), h('button', { class: 'speak-btn', 'aria-label': '천천히 듣기', onclick: guard(() => ctx.speak(w.theirs, { rate: .6 })) }, '🐢')] : [];
          const tools = h('div', { class: 'rs-tools' }, ...sound, mean);
          const tip = h('div', { class: 'sc-hint' }, h('button', { class: 'btn btn-small', onclick: () => { onPeek(); tip.replaceChildren(...w.hints.map(t => h('span', { class: 'sp-chip' }, t))); } }, '💡 힌트 보기'));
          const bubble = (en, meaning) => h('div', { class: 'rs-order' }, h('span', { class: 'rs-face', 'aria-hidden': 'true' }, w.face), h('div', { class: 'rs-say' }, h('small', { class: 'rs-rank' }, w.role), h('b', { class: 'rs-en' }, en), ...meaning));
          const mine = h('div', { class: 'sc-me' }, h('small', {}, '내 대사'), h('b', { class: 'sc-ko' }, w.say), tip);
          // 다시 말하기는 문제마다 상황이 달라서 어디인지 먼저 알려 준다
          const el = h('div', { class: 'sc-talk' }, w.again ? h('div', { class: 'sc-place' }, w.place) : null, bubble(w.theirs, [ko, tools]), mine);
          later(() => { if (!ear) ctx.say(w.theirs); }, 250);
          return {
            el,
            // said: 맞힌 문장. 모범 답과 다르면 모범 답도 함께 보여 준다
            reveal(said) {
              tools.hidden = true;
              const main = said || w.ex, also = [w.ex, ...w.also].filter(x => x !== main).slice(0, 2);
              tip.replaceWith(h('div', { class: 'sc-en' }, main), h('div', { class: 'sc-also' }, h('b', {}, '이렇게도 말해'), also.map(x => h('div', {}, x))));
              if (w.end) el.append(bubble(w.end[0], [h('small', { class: 'rs-ko' }, w.end[1])]));
            },
          };
        },
        build(w) {
          const tokens = sentenceTokens(w.ex);
          const tiles = buildTiles([...tokens, ...decoyWords(tokens, round.pool, 2, ctx.rng)], ctx.rng);
          const pool = h('div', { class: 'lb-pool' }, tiles.map(t => h('span', { class: 'sp-chip' }, t)));
          return {
            el: h('div', { class: 'sp-ask' }, h('div', { class: 'lb-ko big' }, w.exKo), pool),
            reveal() { pool.replaceChildren(h('div', { class: 'ls-text' }, highlightWord(w.ex, w.en))); },
          };
        },
      };

      show();
      return () => { alive = false; timers.forEach(clearTimeout); ear?.abort(); ctx.stopSpeaking(); };
    },
  };
}
