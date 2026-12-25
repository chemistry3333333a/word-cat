// 홈의 캐릭터가 하는 동작(순수 함수). line: 만졌을 때 하는 영어 한마디, prop: 함께 나오는 소품, go: 움직이면서 하는 동작
const act = (id, ms, line, extra = {}) => ({ id, ms, line, ...extra });
export const ACTS = [
  act('hop', 1000, 'Jump! 점프!'),
  act('spin', 1100, 'Spin around! 빙글빙글!'),
  act('dance', 3200, 'Let’s dance! 같이 춤추자!', { prop: 'notes' }),
  act('stretch', 1700, 'Stretch! 쭉쭉 기지개!'),
  act('roll', 1700, 'Roll, roll! 데굴데굴!', { go: true }),
  act('yarn', 2600, 'Catch the ball! 공 잡아라!', { prop: 'yarn', go: true }),
  act('butterfly', 3400, 'Look! A butterfly! 나비다!', { prop: 'butterfly' }),
  act('eat', 2800, 'Yummy! 냠냠, 맛있다!', { prop: 'fish' }),
  act('bow', 1500, 'Nice to meet you! 만나서 반가워!'),
  act('cheer', 2000, 'You can do it! 넌 할 수 있어!', { prop: 'stars' }),
  act('peek', 2000, 'Peekaboo! 까꿍!'),
  act('sleep', 5200, 'I’m sleepy… 졸려…', { prop: 'zzz' }),
];
const STROLL = { id: 'walk', ms: 0, go: true };

// 혼자 있을 때 다음에 할 일: 반은 산책, 반은 동작. 같은 동작을 잇달아 하지 않고, 밤에는 자주 존다
export function nextAct(last, hour, rng = Math.random) {
  if (last !== 'walk' && rng() < .55) return STROLL;
  const list = ACTS.filter(a => a.id !== last), late = hour >= 21 || hour < 6;
  if (late && last !== 'sleep' && rng() < .35) return ACTS.find(a => a.id === 'sleep');
  return list[Math.floor(rng() * list.length)];
}
// 만졌을 때: 자는 것 말고, 바로 앞에 한 것 말고
export function tapAct(last, rng = Math.random) {
  const list = ACTS.filter(a => a.id !== last && a.id !== 'sleep');
  return list[Math.floor(rng() * list.length)];
}
// 걸어갈 자리: 지금 자리에서 눈에 띄게 떨어진 곳(min~max 안)
export function strollTo(x, min, max, rng = Math.random) {
  if (max - min < 30) return x;
  const to = min + rng() * (max - min);
  return Math.abs(to - x) >= 30 ? Math.round(to) : Math.round(x - min > max - x ? min : max);
}
