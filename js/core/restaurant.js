// 고양이 식당(읽기 RS, 듣기 RL): 손님의 영어 주문을 그때그때 만들고, 쟁반에 담은 것과 견준다
// 기록은 단어장과 따로 stats.restaurant에 남긴다
import { shuffle } from './choices.js';

// 이름: [한 개, 여러 개, 우리말, 세는 말, 그림]
const F = (one, many, ko, unit, emoji, more = {}) => ({ one, many, ko, unit, emoji, ...more });
// add: [영어, 우리말, 그림] — 넣거나 빼는 것
export const FOODS = {
  apple: F('apple', 'apples', '사과', '개', '🍎'),
  banana: F('banana', 'bananas', '바나나', '개', '🍌'),
  orange: F('orange', 'oranges', '오렌지', '개', '🍊'),
  peach: F('peach', 'peaches', '복숭아', '개', '🍑'),
  egg: F('egg', 'eggs', '달걀', '개', '🥚'),
  cookie: F('cookie', 'cookies', '쿠키', '개', '🍪'),
  donut: F('donut', 'donuts', '도넛', '개', '🍩'),
  cupcake: F('cupcake', 'cupcakes', '컵케이크', '개', '🧁'),
  lemon: F('lemon', 'lemons', '레몬', '개', '🍋'),
  taco: F('taco', 'tacos', '타코', '개', '🌮'),
  riceball: F('rice ball', 'rice balls', '주먹밥', '개', '🍙'),
  juice: F('juice', 'juices', '주스', '잔', '🧃', { size: true }),
  milk: F('milk', 'milks', '우유', '잔', '🥛', { size: true }),
  coffee: F('coffee', 'coffees', '커피', '잔', '☕', { size: true }),
  soup: F('soup', 'soups', '수프', '그릇', '🍲', { size: true }),
  soda: F('soda', 'sodas', '탄산음료', '잔', '🥤', { size: true, add: ['ice', '얼음', '🧊'] }),
  icecream: F('ice cream', 'ice creams', '아이스크림', '개', '🍨', { size: true, add: ['strawberries', '딸기', '🍓'] }),
  cake: F('cake', 'cakes', '케이크', '개', '🍰', { size: true, add: ['cherries', '체리', '🍒'] }),
  pizza: F('pizza', 'pizzas', '피자', '판', '🍕', { size: true, add: ['mushrooms', '버섯', '🍄'] }),
  salad: F('salad', 'salads', '샐러드', '접시', '🥗', { size: true, add: ['nuts', '견과류', '🥜'] }),
  burger: F('burger', 'burgers', '햄버거', '개', '🍔', { add: ['cheese', '치즈', '🧀'] }),
  sandwich: F('sandwich', 'sandwiches', '샌드위치', '개', '🥪', { add: ['tomatoes', '토마토', '🍅'] }),
  hotdog: F('hot dog', 'hot dogs', '핫도그', '개', '🌭', { add: ['onions', '양파', '🧅'] }),
  pancake: F('pancake', 'pancakes', '팬케이크', '개', '🥞', { add: ['honey', '꿀', '🍯'] }),
};
const ids = Object.keys(FOODS);
const PLAIN = ids.filter(k => !FOODS[k].size && !FOODS[k].add);
const SIZED = ids.filter(k => FOODS[k].size);
const ADDED = ids.filter(k => FOODS[k].add);
export const CUSTOMERS = ['🐶', '🐰', '🐻', '🦊', '🐼', '🐸', '🐷', '🐯', '🐵', '🐨', '🦁', '🐮'];

// 접시 하나는 '음식:모양'. 모양: ''(그대로) s(작은) l(큰) w(넣은) n(뺀)
export const dish = (food, form = '') => `${food}:${form}`;
export const partsOf = id => { const [food, form] = id.split(':'); return { ...FOODS[food], food, form }; };
const other = { s: 'l', l: 's', w: 'n', n: 'w' };
export const twinOf = id => { const { food, form } = partsOf(id); return form ? dish(food, other[form]) : null; };

const NUM = ['', '', 'two', 'three', 'four', 'five', 'six'];
const NUM_KO = ['', '한', '두', '세', '네', '다섯', '여섯'];
const article = s => (/^[aeiou]/.test(s) ? 'an' : 'a');
export function phraseEn(id, n) {
  const p = partsOf(id), size = { s: 'small ', l: 'large ' }[p.form] || '';
  const tail = p.form === 'w' ? ` with ${p.add[0]}` : p.form === 'n' ? ` with no ${p.add[0]}` : '';
  const name = size + (n === 1 ? p.one : p.many);
  return `${n === 1 ? article(name) : NUM[n]} ${name}${tail}`;
}
export function nameKo(id) {
  const p = partsOf(id);
  return `${{ s: '작은 ', l: '큰 ', w: `${p.add?.[1]} 넣은 `, n: `${p.add?.[1]} 뺀 ` }[p.form] || ''}${p.ko}`;
}
export const phraseKo = (id, n) => `${nameKo(id)} ${NUM_KO[n]} ${partsOf(id).unit}`;

// '로/으로': 받침이 없거나 ㄹ이면 로
export const toRo = s => { const c = (s.charCodeAt(s.length - 1) - 0xac00) % 28; return s + (c === 0 || c === 8 ? '로' : '으로'); };
const listEn = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const cap = s => s[0].toUpperCase() + s.slice(1);
const ASK = [
  x => `${cap(x)}, please.`,
  x => `Can I have ${x}, please?`,
  x => `I'd like ${x}, please.`,
  x => `Could I get ${x}?`,
  x => `I'll have ${x}.`,
];

// 마음이 바뀌는 손님(가장 어려운 주문). lines를 바꾸고, 덧붙이는 말을 돌려준다
export const TWISTS = {
  more(lines, rng) {
    const l = pick(lines, rng);
    l.n = l.n === 1 ? 2 + Math.floor(rng() * 2) : l.n === 2 ? 3 : 2;
    return { en: `Oh, sorry! Make that ${phraseEn(l.id, l.n)}.`, ko: `아, 잠깐만요! ${toRo(phraseKo(l.id, l.n))} 바꿔 주세요.` };
  },
  cancel(lines, rng) {
    const [l] = lines.splice(Math.floor(rng() * lines.length), 1), p = partsOf(l.id);
    return { en: `Actually, I don't need the ${l.n === 1 ? p.one : p.many}.`, ko: `아, ${p.ko} 빼 주세요.` };
  },
  swap(lines, rng, spare) {
    const l = pick(lines, rng), p = partsOf(l.id), many = l.n > 1, n = 1 + Math.floor(rng() * 2);
    l.id = spare; l.n = n;
    return { en: `Wait! Can I change the ${many ? p.many : p.one} to ${phraseEn(spare, n)}?`, ko: `잠깐만요! ${p.ko} 말고 ${toRo(phraseKo(spare, n))} 바꿔 주세요.` };
  },
  friend(lines) {
    for (const l of lines) l.n *= 2;
    return { en: 'And the same for my friend, please.', ko: '친구도 똑같이 주세요.' };
  },
};
const pick = (a, rng) => a[Math.floor(rng() * a.length)];

// 수수께끼 손님: [음식, 영어, 우리말, 쉬운 것인지, 함께 두면 헷갈리는 음식]
const RIDDLES = [
  ['banana', 'I want a long, yellow fruit.', '길고 노란 과일을 주세요.', true],
  ['apple', "I'd like a round, red fruit.", '둥글고 빨간 과일을 주세요.', true, 'peach orange'],
  ['lemon', 'I want a yellow fruit. It is very sour!', '노란 과일을 주세요. 아주 셔요!', true, 'banana orange'],
  ['orange', 'I want a round fruit. Its name is also a color!', '둥근 과일을 주세요. 이름이 색깔 이름이기도 해요!', true, 'peach lemon'],
  ['milk', "I'd like a white drink. It comes from a cow.", '하얀 음료를 주세요. 소에게서 나와요.', true],
  ['donut', 'I want something sweet with a hole in the middle.', '가운데에 구멍이 있는 달콤한 것을 주세요.', true],
  ['riceball', 'I want a ball of rice.', '밥을 동그랗게 뭉친 것을 주세요.', true],
  ['juice', 'I want a drink made from fruit.', '과일로 만든 음료를 주세요.', true, 'soda'],
  ['egg', 'I want something from a chicken. You can boil it or fry it.', '닭에게서 나오는 것을 주세요. 삶거나 부쳐 먹을 수 있어요.', true],
  ['coffee', "I'd like a hot, black drink. It is for grown-ups.", '뜨겁고 검은 음료를 주세요. 어른들이 마셔요.', false, 'soup soda'],
  ['icecream', 'I want something cold and sweet. It melts fast!', '차갑고 달콤한 것을 주세요. 빨리 녹아요!', false, 'soda juice milk'],
  ['pizza', 'I want something round and flat with cheese. You cut it into slices.', '치즈가 올라간 둥글고 납작한 것을 주세요. 조각으로 잘라 먹어요.', false],
  ['cookie', 'I want something small, round and crunchy. It is good with milk.', '작고 둥글고 바삭한 것을 주세요. 우유랑 잘 어울려요.', false, 'apple donut cupcake pancake'],
  ['soup', 'I want something hot. I eat it with a spoon.', '뜨거운 것을 주세요. 숟가락으로 먹어요.', false, 'coffee icecream'],
  ['salad', 'I want something healthy. It is a bowl of green vegetables.', '몸에 좋은 것을 주세요. 초록 채소가 담긴 그릇이에요.', false, 'soup'],
  ['cake', 'It is my birthday! I want something with candles on it.', '오늘은 제 생일이에요! 초를 꽂는 것을 주세요.', false, 'cupcake pancake'],
  ['hotdog', "It has 'dog' in its name, but it is not a dog. I want that!", "이름에 '개(dog)'가 들어가지만 개는 아니에요. 그걸 주세요!", false],
  ['soda', 'I want a cold drink with lots of bubbles.', '거품이 많은 차가운 음료를 주세요.', false, 'juice milk'],
  ['pancake', 'I want something flat and soft. I cook it in a pan and put honey on it.', '납작하고 부드러운 것을 주세요. 팬에 굽고 꿀을 뿌려요.', false, 'pizza'],
  ['peach', 'I want a soft, pink fruit with a big seed inside.', '안에 큰 씨가 있는 부드러운 분홍색 과일을 주세요.', false, 'apple orange'],
  ['cupcake', 'I want a very small cake in a paper cup.', '종이컵에 담긴 아주 작은 케이크를 주세요.', false, 'cake'],
].map(([food, en, ko, easy, not = '']) => ({ food, en, ko, easy, not: not ? not.split(' ') : [] }));
export { RIDDLES };

const PEOPLE = ['', '', '두', '세', '네'];
// 우리말 조사 '을/를'
const eul = s => s + ((s.charCodeAt(s.length - 1) - 0xac00) % 28 ? '을' : '를');
// 크기를 견주는 말: [영어(이름), 우리말(이름), 고를 크기, 어려운 말인지]
const SIZES = [
  [x => `I'll take the bigger ${x}, please.`, x => `더 큰 ${x} 주세요.`, 'l'],
  [x => `I'll take the smaller ${x}, please.`, x => `더 작은 ${x} 주세요.`, 's'],
  [x => `Which ${x} is bigger? I want that one.`, x => `${x}, 어느 게 더 커요? 그걸로 주세요.`, 'l'],
  [x => `I'd like ${article(x)} ${x}, but not the large one.`, x => `${x} 주세요. 큰 것 말고요.`, 's', true],
  [x => `I'd like ${article(x)} ${x}, but not the small one.`, x => `${x} 주세요. 작은 것 말고요.`, 'l', true],
];

export const MAX_LEVEL = 4;
export const SHELF = { 1: 6, 2: 6, 3: 9, 4: 9 };
// 손님 유형. basic: 말한 그대로 담기, riddle: 수수께끼, group: 여러 명, picky: 못 먹는 것, compare: 크기 비교
export const KINDS = { 1: ['basic', 'riddle', 'group'], 2: ['basic', 'riddle', 'group', 'picky', 'compare'], 3: ['basic', 'riddle', 'group', 'picky', 'compare'], 4: ['basic', 'riddle', 'group', 'picky', 'compare'] };

// 저마다 { lines, say, tip } 을 돌려준다. ban: 선반에 두면 안 되는 음식. tip: 첫 음식을 틀렸을 때 냥이가 하는 말
const MAKERS = {
  // 단계: 1 개수 / 2 크기 / 3 넣고 빼기 / 4 마음이 바뀌는 손님
  basic(level, k, rng, twist) {
    const makers = { 1: [k.plain, k.plain], 2: [k.sized, k.plain], 3: [k.added, k.sized, k.plain], 4: [pick([k.sized, k.added], rng), k.plain] }[level];
    const most = level === 1 || level === 4 ? 3 : 2;
    const lines = shuffle(makers, rng).map(make => ({ id: make(), n: 1 + Math.floor(rng() * most) }));
    if (level === 4 && twist === 'friend') for (const l of lines) l.n = Math.min(l.n, 2);
    // 1단계에서 모두 하나씩이면 수를 읽을 일이 없다
    if (level === 1 && lines.every(l => l.n === 1)) lines[0].n = 2;
    const said = lines.map(l => l.id);
    const say = [{ en: pick(ASK, rng)(listEn(lines.map(l => phraseEn(l.id, l.n)))), ko: `${lines.map(l => phraseKo(l.id, l.n)).join(', ')} 주세요.` }];
    if (level < 4) return { lines, say };
    const spare = k.plain();
    say.push(TWISTS[twist](lines, rng, spare));
    return { lines, say, also: [...said, spare] };
  },
  riddle(level, k, rng) {
    const r = pick(RIDDLES.filter(x => (level === 1 ? x.easy : level === 2 || !x.easy)), rng), n = level === 1 ? 1 : 1 + Math.floor(rng() * 2);
    k.ban(r.food, ...r.not);
    const say = [{ en: r.en, ko: r.ko }];
    if (n > 1) say.push({ en: `I'll take ${NUM[n]}!`, ko: `${NUM_KO[n]} ${FOODS[r.food].unit} 주세요!` });
    return { lines: [{ id: dish(r.food), n }], say, tip: `수수께끼의 답은 ${FOODS[r.food].one}, ${FOODS[r.food].ko}!` };
  },
  group(level, k, rng) {
    const id = level === 1 ? k.plain() : level === 2 ? k.sized() : pick([k.sized, k.added], rng)();
    const people = 2 + Math.floor(rng() * (level === 1 ? 2 : 3)), each = level > 2 && people < 4 ? 1 + Math.floor(rng() * 2) : 1;
    const one = phraseEn(id, each).replace(/^an? /, 'one ');
    return { lines: [{ id, n: people * each }],
      say: [{ en: `There are ${NUM[people]} of us.`, ko: `저희는 ${PEOPLE[people]} 명이에요.` }, { en: level > 2 && /with/.test(one) ? `We each want ${one}.` : `${cap(one)} each, please.`, ko: `한 명에 ${phraseKo(id, each)}씩 주세요.` }],
      tip: `${PEOPLE[people]} 명이 ${NUM_KO[each]} ${partsOf(id).unit}씩이면 모두 몇 ${partsOf(id).unit}일까? each는 '한 명마다'라는 뜻이야!` };
  },
  picky(level, k, rng) {
    const id = dish(k.take(ADDED), 'n'), p = partsOf(id), n = level === 2 ? 1 : 1 + Math.floor(rng() * 2), [en, ko] = p.add;
    const like = en === 'ice' || rng() < .5, no = like ? `I don't like ${en}.` : `I can't eat ${en}.`;
    const plain = phraseEn(dish(p.food), n);
    return { lines: [{ id, n }], say: [{ en: no, ko: like ? `저는 ${eul(ko)} 안 좋아해요.` : `저는 ${eul(ko)} 못 먹어요.` }, { en: `Can I have ${plain}, please?`, ko: `${phraseKo(dish(p.food), n)} 주세요.` }],
      tip: `${like ? "don't like" : "can't eat"} ${en}라고 했으니까 ${ko} 뺀 것을 줘야 해!` };
  },
  compare(level, k, rng) {
    const [en, ko, form] = pick(SIZES.filter(x => level > 2 || !x[3]), rng), food = k.take(SIZED.filter(x => !['milk', 'soup'].includes(x)));
    return { lines: [{ id: dish(food, form), n: 1 }], say: [{ en: en(FOODS[food].one), ko: ko(FOODS[food].ko) }],
      tip: /not the/.test(en('x')) ? "'not the ~ one'은 '그것 말고'라는 뜻이야!" : 'bigger는 더 큰 것, smaller는 더 작은 것이야!' };
  },
};

export function makeOrder(level, rng = Math.random, { kind = 'basic', twist = pick(Object.keys(TWISTS), rng) } = {}) {
  const used = new Set();
  const take = pool => { const x = pick(pool.filter(y => !used.has(y)), rng); used.add(x); return x; };
  const k = { take, ban: (...foods) => foods.forEach(x => used.add(x)), plain: () => dish(take(PLAIN)), sized: () => dish(take(SIZED), pick(['s', 'l'], rng)), added: () => dish(take(ADDED), pick(['w', 'n'], rng)) };
  const { lines, say, tip = '', also = [] } = MAKERS[kind](level, k, rng, twist), main = lines[0].id;
  // 3단계부터는 새 유형 손님도 하나를 더 시킨다
  if (kind !== 'basic' && level > 2) {
    const more = { id: k.plain(), n: 1 + Math.floor(rng() * 2) };
    lines.push(more);
    say.push({ en: `And ${phraseEn(more.id, more.n)}, please.`, ko: `그리고 ${phraseKo(more.id, more.n)} 주세요.` });
  }
  // 선반: 주문한 것, 크기나 재료만 다른 짝, 상관없는 음식
  const shelf = [...new Set([...lines.map(l => l.id), ...also].flatMap(id => [id, twinOf(id)]).filter(Boolean))];
  while (shelf.length < SHELF[level]) shelf.push(k.plain());
  const en = say.map(x => x.en).join(' ');
  return { key: `order:${en}`, kind, level, say, en, ko: [say.map(x => x.ko).join(' ')], want: Object.fromEntries(lines.map(l => [l.id, l.n])), main, tip, shelf: shuffle(shelf, rng), face: pick(CUSTOMERS, rng) };
}

export const TRAY_MAX = 12;
export const countTray = tray => tray.reduce((o, id) => ({ ...o, [id]: (o[id] || 0) + 1 }), {});
// 주문과 쟁반에서 다른 것만: [{ id, want, got }]
export function trayDiff(want, tray) {
  const got = countTray(tray);
  return [...new Set([...Object.keys(want), ...Object.keys(got)])]
    .map(id => ({ id, want: want[id] || 0, got: got[id] || 0 })).filter(d => d.want !== d.got);
}
// 틀린 까닭을 냥이가 한마디로. order에 tip이 있으면 그 손님 말의 뜻부터 짚는다
export function mixUp({ want, tip, main }, tray) {
  const diff = trayDiff(want, tray);
  if (tip && diff.some(d => d.id === main)) return tip;
  const missed = diff.find(d => d.want && !d.got), extra = diff.filter(d => !d.want);
  if (missed && extra.some(d => d.id === twinOf(missed.id))) {
    const { form, add } = partsOf(missed.id);
    return { s: 'small은 작은 것, large는 큰 것이야!', l: 'small은 작은 것, large는 큰 것이야!', w: `with ${add?.[0]}는 넣고, with no ${add?.[0]}는 빼는 거야!`, n: `with ${add?.[0]}는 넣고, with no ${add?.[0]}는 빼는 거야!` }[form];
  }
  if (missed) return `${nameKo(missed.id)}, 쟁반에 없었어!`;
  if (extra.length) return `${nameKo(extra[0].id)}, 손님이 달라고 한 게 아니야!`;
  return diff.length ? '몇 개인지 다시 세어 볼까?' : '';
}

const LEVEL_AT = [0, 5, 14, 28];
const RANKS = [[0, '새로 연 식당'], [10, '동네 식당'], [30, '동네 맛집'], [80, '전설의 맛집']];
// read·heard: 읽기와 듣기 점수(난이도는 따로 오른다), served: 둘을 합쳐 잘 대접한 손님 수
const recordOf = state => state.stats.restaurant || { read: 0, heard: 0, served: 0 };
const scoreKey = listen => (listen ? 'heard' : 'read');
export const restaurantLevel = (state, listen = false) => LEVEL_AT.filter(p => (recordOf(state)[scoreKey(listen)] || 0) >= p).length;
export function restaurantRank(state) {
  const { served } = recordOf(state), i = RANKS.findLastIndex(([at]) => served >= at);
  return { name: RANKS[i][1], served, next: RANKS[i + 1] ? RANKS[i + 1][0] - served : 0 };
}

// 한 판의 손님 유형: 같은 유형이 잇따라 오지 않는다. 마지막 단계는 마음이 바뀌는 손님(basic)이 두 번 온다
export function roundKinds(level, n, rng = Math.random) {
  if (level === MAX_LEVEL) {
    const others = shuffle(KINDS[level].filter(x => x !== 'basic'), rng);
    return Array.from({ length: n }, (_, i) => (i % 2 ? 'basic' : others[(i / 2) % others.length]));
  }
  const first = pick(KINDS[Math.max(1, level - 1)], rng), rest = [first, ...shuffle(KINDS[level].filter(x => x !== first), rng)];
  return Array.from({ length: n }, (_, i) => rest[i % rest.length]);
}

// 첫 손님은 한 단계 쉽게. 마음이 바뀌는 방식은 한 판 안에서 골고루
export function pickOrders(state, n, rng = Math.random, listen = false) {
  const level = restaurantLevel(state, listen), kinds = roundKinds(level, n, rng), twists = shuffle(Object.keys(TWISTS), rng), faces = shuffle(CUSTOMERS, rng), out = [];
  while (out.length < n) {
    const i = out.length, o = makeOrder(i ? level : Math.max(1, level - 1), rng, { kind: kinds[i], twist: twists[(i >> 1) % twists.length] });
    if (!out.some(x => x.key === o.key)) out.push({ ...o, face: faces[i % faces.length] });
  }
  return out;
}

// 힌트 없이 맞히면 +1, 틀리면 -1
export function recordOrders(state, answers, listen = false) {
  const r = (state.stats.restaurant ||= { read: 0, heard: 0, served: 0 }), k = scoreKey(listen);
  for (const a of answers) {
    if (a.correct) r.served += 1;
    if (!a.hint) r[k] = Math.max(0, (r[k] || 0) + (a.correct ? 1 : -1));
  }
}
