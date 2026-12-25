// 냥이 한마디(순수 함수): 오랜만에 왔을 때, 생일일 때
import { daysBetween } from './date.js';

// 생일: profile.birthday = 'MM-DD'
export const isBirthday = (state, today) => !!state.profile.birthday && today.slice(5) === state.profile.birthday;

// 마지막으로 공부한 날(오늘 제외)부터 며칠이 지났는지. 기록이 없으면 null
export function daysAway(state, today) {
  const last = Object.keys(state.days).filter(d => d < today && state.days[d]?.rounds > 0).sort().at(-1);
  return last ? daysBetween(last, today) : null;
}

// 홈 말풍선에 먼저 띄울 인사. 없으면 null
//   생일 > 오랜만(3일 이상, 오늘 아직 안 했을 때)
export function catGreeting(state, today) {
  const name = state.profile.name ? `${state.profile.name}, ` : '';
  if (isBirthday(state, today)) return `${name}생일 축하해! 🎂 오늘은 냥이가 제일 크게 응원할게냥!`;
  const playedToday = (state.days[today]?.rounds || 0) > 0;
  const away = daysAway(state, today);
  if (!playedToday && away >= 7) return `${name}너무 보고 싶었다냥! 😿 ${away}일 만이야. 한 판만 같이 하자!`;
  if (!playedToday && away >= 3) return `${name}보고 싶었다냥! 😻 ${away}일 만이야`;
  return null;
}

// 생일 축하 화면은 그해에 한 번만
export function birthdayPartyDue(state, today) {
  return isBirthday(state, today) && state.stats.birthdayParty !== today.slice(0, 4);
}

// 홈에서 냥이를 만졌을 때 한마디. 바로 앞에 한 말은 피한다
const PET = ['골골골… 기분 좋다냥!', '헤헤, 간지럽다냥!', '한 번 더 쓰다듬어 줘!', '오늘도 같이 놀자냥!', '너랑 있으면 신난다냥!', 'I like you! 네가 좋다냥!', 'High five! 하이파이브!', 'Let’s play! 같이 놀자!', 'You are great! 넌 정말 멋져!'];
const PET_AT = [[5, '아직 졸리다냥… 하암'], [11, 'Good morning! 좋은 아침이야!'], [17, 'Good afternoon! 좋은 오후야!'], [21, 'Good evening! 좋은 저녁이야!'], [24, 'Good night! 일찍 자야 키가 큰다냥']];
export function petLine(last, hour, rng = Math.random) {
  const list = [...PET, PET_AT.find(([to]) => hour < to)[1]].filter(x => x !== last);
  return list[Math.floor(rng() * list.length)];
}
