// 문법 게임 공통(시제·조동사·비교급·의문사·전치사·to부정사·접속사): 뜻별 문장으로 퀴즈와 문장 만들기 문제를 만든다. 기록은 단어장과 따로 stats[name]에
//   topics: [{ id, meaning, tip(짧은 설명), alike?, pair?, close?, items: [[빈칸(___) 문장, 우리말 뜻, 빈칸 말, 틀린 보기?]] }]
//     틀린 보기(시제처럼 문장마다 동사가 다를 때): 이 문장에만 쓰는 오답 3개. 있으면 alike·pair·wrong 대신 쓴다
//     alike: 빈칸에 넣어도 뜻이 통해서 오답으로 쓰지 않는 말, pair: 꼭 함께 내는 헷갈리는 오답, close: 뜻 보기로 함께 내지 않는 비슷한 뜻
//   wrong: 빈칸 오답 후보 { statement, question(빈칸이 맨 앞) }, decoys: 문장 만들기에 섞는 한 단어 조각 후보
import { shuffle } from './choices.js';

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// 뜻마다 별: 맞힌(마지막에 틀리지 않은) 문장 수 1개 → 1, 3개 → 2, 6개 → 3
export const STAR_AT = [1, 3, 6];

export function makeGrammar({ name, label, topics, wrong, decoys: decoyWords }) {
  const byId = new Map(topics.map(m => [m.id, m]));

  const ITEMS = topics.flatMap(m => m.items.map(([text, ko, answer, wrongs], i) => {
    const [before, after] = text.split('___');
    const first = before === '';
    const ex = `${before}${first ? cap(answer) : answer}${after}`;
    return { key: `${name}:${m.id}${i}`, fn: m.id, meaning: m.meaning, tip: m.tip, before, after, answer, first, ex, en: ex, exKo: ko, ko: [ko], ...(wrongs ? { wrongs } : {}) };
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
    const c = x => (it.first ? cap(x) : x);
    if (it.wrongs) return shuffle([it.answer, ...shuffle(it.wrongs, rng).slice(0, 3)], rng).map(c);
    const m = byId.get(it.fn);
    const bad = new Set([...(m.alike || []), it.answer]);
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
    const used = new Set([...(m.alike || []), it.answer].flatMap(x => x.toLowerCase().split(' ')));
    for (const w of it.ex.toLowerCase().split(/\s+/)) used.add(w.replace(/[^a-z']/g, ''));
    // 이 문장의 틀린 보기에서 나온 조각(plays, is …)이 가장 헷갈린다
    const own = [...new Set((it.wrongs || []).flatMap(x => x.toLowerCase().split(' ')))].filter(x => !used.has(x));
    const pair = [...shuffle(own, rng), ...(m.pair || []).filter(x => !x.includes(' ') && !used.has(x) && !own.includes(x))];
    const rest = shuffle(decoyWords.filter(x => !used.has(x) && !pair.includes(x)), rng);
    return [...pair, ...rest].slice(0, n).map(x => (it.first ? cap(x) : x));
  }

  const buildWords = (items, rng = Math.random) => items.map(it => ({ ...it, decoys: decoys(it, 2, rng) }));

  // 아직 한 번도 풀어 보지 않은 뜻이면 문제 앞에 배우기 카드를 보여 준다
  const seen = (state, fn) => ITEMS.some(x => x.fn === fn && recordOf(state, x.key));
  //   예문은 정답이 드러나지 않게 같은 뜻의 다른 문장으로
  const withIntro = (state, list) => list.map(x => {
    if (seen(state, x.fn)) return x;
    const other = ITEMS.find(y => y.fn === x.fn && y.key !== x.key && y.answer === x.answer) || ITEMS.find(y => y.fn === x.fn && y.key !== x.key);
    const word = other.first ? other.ex.slice(0, other.answer.length) : other.answer;
    return { ...x, intro: { word, before: other.before, after: other.after, ex: other.ex, exKo: other.exKo } };
  });

  // 문법 지도: 뜻마다 별과 기록, 예문 세 개
  function mastery(state) {
    return topics.map(m => {
      const items = ITEMS.filter(x => x.fn === m.id);
      const recs = items.map(x => recordOf(state, x.key)).filter(Boolean);
      const good = recs.filter(r => r.right > 0 && !r.missed).length;
      const right = recs.reduce((t, r) => t + r.right, 0), wrong = recs.reduce((t, r) => t + r.wrong, 0);
      return { id: m.id, meaning: m.meaning, tip: m.tip, words: Object.entries(items.reduce((c, x) => ((c[x.answer] = (c[x.answer] || 0) + 1), c), {})).sort((p, q) => q[1] - p[1]).map(([w]) => w).slice(0, 3), examples: items.slice(0, 3), stars: STAR_AT.filter(n => good >= n).length, right, wrong, tried: recs.length > 0 };
    });
  }

  // 부모님 기록: 틀린 적 있는 뜻을 정답률 낮은 순서로
  const weak = state => mastery(state).filter(t => t.wrong > 0)
    .map(t => ({ ...t, label, rate: t.right / (t.right + t.wrong) }))
    .sort((a, b) => a.rate - b.rate || b.wrong - a.wrong);

  // 틀렸을 때 냥이가 하는 말: 고른 말(뜻)이 어느 뜻인지 짚어 준다. 모르면 그 뜻의 설명으로
  function mixUp(q, picked) {
    const m = byId.get(q.fn);
    const p = String(picked).toLowerCase();
    if (q.type === 'meaning') {
      const other = topics.find(t => t.meaning === picked);
      return other && other.items.some(([, , a]) => a === q.answer)
        ? `‘${q.word}’가 ‘${other.meaning}’일 때도 있지만, 여기선 ‘${m.meaning}’이다냥!`
        : `여기 ‘${q.word}’는 ‘${m.meaning}’이다냥!`;
    }
    // 고른 말이 여러 뜻에 나오면: 이 뜻과 가까운 뜻 → 그 말이 가장 많이 나오는 뜻
    //   (taller 자리에 tallest, because 자리에 so). 어느 뜻의 정답도 아니면(is play 같은 틀린 모양) 규칙을 다시 짚어 준다
    const uses = t => (t.id === m.id || (m.alike || []).some(a => a.toLowerCase() === p) ? 0 : t.items.filter(([, , a]) => a.toLowerCase() === p).length);
    const near = new Set([...(m.close || []), ...topics.filter(t => (t.close || []).includes(m.id)).map(t => t.id)]);
    const other = topics.filter(t => uses(t) > 0).sort((a, b) => near.has(b.id) - near.has(a.id) || uses(b) - uses(a))[0];
    return other ? `‘${q.right}’ = ${m.meaning}, ‘${picked}’ = ${other.meaning}. 헷갈리지 마냥!` : `냥이 힌트: ${m.tip}`;
  }

  return {
    name, label, topics, ITEMS, record, pick, fillOptions, meaningOptions, questions, decoys, buildWords, seen, mastery, weak, mixUp,
    // 오답 노트: 마지막에 틀린 문장들, 그 문장만으로 다시 푸는 퀴즈
    missed: state => ITEMS.filter(x => recordOf(state, x.key)?.missed),
    notesRound: (state, n, rng = Math.random) => questions(shuffle(ITEMS.filter(x => recordOf(state, x.key)?.missed), rng).slice(0, n), rng),
    // 보스전: 배우기 카드 없이 여러 뜻을 섞어서
    bossRound: (state, n, rng) => questions(pick(state, n, rng), rng),
    quizRound: (state, n, rng) => withIntro(state, questions(pick(state, n, rng), rng)),
    buildRound: (state, n, rng) => withIntro(state, buildWords(pick(state, n, rng), rng)),
  };
}
