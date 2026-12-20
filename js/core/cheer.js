// 칭찬 규칙(순수 함수): 몇 번 이어서 맞혔을 때 크게 칭찬할지, 끝났을 때 어떤 잔치를 열지

// fast: 답이 빠르게 이어지는 게임은 방해되지 않게 10번마다만
export function createStreak(fast = false) {
  let streak = 0;
  return {
    hit() {
      streak += 1;
      const milestone = fast ? streak % 10 === 0 : streak === 3 || (streak >= 5 && streak % 5 === 0);
      return { streak, milestone };
    },
    miss() { streak = 0; },
  };
}

export const PARTIES = {
  3: ['cannons', 'fireworks', 'starfall', 'balloons'],
  2: ['cannons', 'petals', 'bubbles'],
  1: ['sparkle'],
};

// 별 개수에 맞는 잔치를 고르되, 바로 전과 같은 것은 피한다
export function pickParty(stars, rng = Math.random, last = null) {
  const all = PARTIES[stars] || PARTIES[1];
  const rest = all.filter(p => p !== last);
  const pool = rest.length ? rest : all;
  return pool[Math.floor(rng() * pool.length)];
}
