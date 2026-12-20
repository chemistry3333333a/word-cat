// 문법 게임 공통(조동사·의문사·전치사): 뜻별 문장으로 퀴즈와 문장 만들기 문제를 만든다. 기록은 단어장과 따로 stats[name]에
//   topics: [{ id, meaning, alike, pair?, close?, items: [[빈칸(___) 문장, 우리말 뜻, 빈칸 말]] }]
//     alike: 빈칸에 넣어도 뜻이 통해서 오답으로 쓰지 않는 말, pair: 꼭 함께 내는 헷갈리는 오답, close: 뜻 보기로 함께 내지 않는 비슷한 뜻
//   wrong: 빈칸 오답 후보 { statement, question(빈칸이 맨 앞) }, decoys: 문장 만들기에 섞는 한 단어 조각 후보
import { shuffle } from './choices.js';

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

export function makeGrammar({ name, topics, wrong, decoys: decoyWords }) {
  const byId = new Map(topics.map(m => [m.id, m]));

  const ITEMS = topics.flatMap(m => m.items.map(([text, ko, answer], i) => {
    const [before, after] = text.split('___');
    const first = before === '';
    const ex = `${before}${first ? cap(answer) : answer}${after}`;
    return { key: `${name}:${m.id}${i}`, fn: m.id, meaning: m.meaning, before, after, answer, first, ex, en: ex, exKo: ko, ko: [ko] };
  }));

  const recordOf = (state, key) => state.stats[name]?.[key];

  function record(state, answers) {
    const all = (state.stats[name] ||= {});
    for (const a of answers) {
      if (a.kind && a.kind !== 'answer') continue;
      const r = (all[a.key] ||= { right: 0, wrong: 0, missed: false });
      r[a.correct ? 'right' : 'wrong'] += 1;
      r.missed = !a.correct; // 마지막에 틀렸는지
    }
  }

  // 뜻마다 한 문장씩. 많이 틀린 뜻일수록 잘 뽑히고, 그 안에서는 틀린 것 → 안 해 본 것 → 적게 해 본 것 순서로
  function pick(state, n, rng = Math.random) {
    const groups = topics.map(m => {
      const items = ITEMS.filter(s => s.fn === m.id);
      const sum = k => items.reduce((t, s) => t + (recordOf(state, s.key)?.[k] || 0), 0);
      const tries = sum('right') + sum('wrong');
      return { items, weight: 1 + (tries ? 4 * sum('wrong') / tries : 0) };
    });
    const out = [];
    while (out.length < n && groups.length) {
      let at = rng() * groups.reduce((t, g) => t + g.weight, 0), k = 0;
      while (k < groups.length - 1 && (at -= groups[k].weight) >= 0) k += 1;
      const [{ items }] = groups.splice(k, 1);
      const turn = s => { const r = recordOf(state, s.key); return r?.missed ? -1 : r ? r.right + r.wrong : 0; };
      out.push(items.map(s => ({ s, t: turn(s), r: rng() })).sort((a, b) => a.t - b.t || a.r - b.r)[0].s);
    }
    return out;
  }

  // 빈칸 문제: 정답 + 꼭 넣는 헷갈리는 말(pair) + 뜻이 통하지 않는 말
  function fillOptions(it, rng = Math.random) {
    const m = byId.get(it.fn);
    const bad = new Set([...m.alike, it.answer]);
    const pair = (m.pair || []).filter(x => !bad.has(x));
    const rest = shuffle((it.first ? wrong.question : wrong.statement).filter(x => !bad.has(x) && !pair.includes(x)), rng);
    return shuffle([it.answer, ...[...pair, ...rest].slice(0, 3)], rng).map(x => (it.first ? cap(x) : x));
  }

  // 뜻 문제: 같은 말이 다른 뜻으로 쓰이는 경우를 먼저 보기로 낸다(must: 의무/추측, in: 안/때)
  function meaningOptions(it, rng = Math.random) {
    const m = byId.get(it.fn);
    const skip = new Set([m.id, ...(m.close || [])]);
    const others = shuffle(topics.filter(x => !skip.has(x.id)), rng);
    const same = others.filter(x => x.items.some(([, , a]) => a === it.answer));
    const wrongs = [...new Set([...same, ...others])].slice(0, 3).map(x => x.meaning);
    return shuffle([m.meaning, ...wrongs], rng);
  }

  // 퀴즈: 빈칸 채우기와 뜻 고르기를 섞는다(뜻 고르기는 셋 중 하나쯤)
  function questions(items, rng = Math.random) {
    return items.map(it => {
      const word = it.first ? cap(it.answer) : it.answer;
      if (rng() < 0.35) return { ...it, type: 'meaning', right: it.meaning, options: meaningOptions(it, rng), word };
      return { ...it, type: 'fill', right: word, options: fillOptions(it, rng) };
    });
  }

  // 문장 만들기: 문장에 없고 뜻도 통하지 않는 조각 두 개를 섞는다
  function decoys(it, n = 2, rng = Math.random) {
    const m = byId.get(it.fn);
    const used = new Set([...m.alike, it.answer].flatMap(x => x.toLowerCase().split(' ')));
    for (const w of it.ex.toLowerCase().split(/\s+/)) used.add(w.replace(/[^a-z']/g, ''));
    const pair = (m.pair || []).filter(x => !x.includes(' ') && !used.has(x));
    const rest = shuffle(decoyWords.filter(x => !used.has(x) && !pair.includes(x)), rng);
    return [...pair, ...rest].slice(0, n).map(x => (it.first ? cap(x) : x));
  }

  const buildWords = (items, rng = Math.random) => items.map(it => ({ ...it, decoys: decoys(it, 2, rng) }));

  return {
    name, topics, ITEMS, record, pick, fillOptions, meaningOptions, questions, decoys, buildWords,
    quizRound: (state, n, rng) => questions(pick(state, n, rng), rng),
    buildRound: (state, n, rng) => buildWords(pick(state, n, rng), rng),
  };
}
