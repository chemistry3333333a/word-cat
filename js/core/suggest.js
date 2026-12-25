// 오늘의 추천 놀이: 적게 해 본 놀이를 하루에 하나씩 권한다. 저장하지 않고 기록에서 다시 계산한다
import { addDays } from './date.js';

const PLAYS = [
  { id: 'RS', text: '손님 주문을 읽고 딱 맞는 음식을 골라 줘' },
  { id: 'RL', voice: true, text: '손님 주문을 귀로 듣고 음식을 내 줘' },
  { id: 'DT', text: '영어 단서를 읽고 누구인지 찾아 줘' },
  { id: 'DL', voice: true, text: '영어 단서를 듣고 누구인지 찾아 줘' },
  { id: 'RP', mic: true, text: '냥이 친구들과 영어로 이야기해 봐' },
  { id: 'W', mic: true, text: '이럴 땐 뭐라고 할까? 영어로 말해 봐' },
];

// 같은 조건이면 날짜로 순서를 정한다(언제 다시 그려도 같다)
function mix(s) {
  let n = 2166136261;
  for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  return (n ^ (n >>> 13)) >>> 0;
}

// 기록이 시작된 날부터 하루씩 골라 온다: 어제 무엇을 권했는지 알아야 이틀 연속 같은 놀이를 피한다.
// 한 판 하거나 한 번 권할 때마다 1씩 늘고, 가장 적은 것을 고른다(권해도 안 하는 놀이만 계속 나오지 않게).
// 오늘 한 판은 세지 않아서 놀고 와도 추천이 바뀌지 않는다
export function suggestGame(state, today, { hasVoice = true, hasMic = true } = {}) {
  const list = PLAYS.filter(p => (hasVoice || !p.voice) && (hasMic || !p.mic));
  const days = state.days || {}, plays = {}, shown = {};
  const first = Object.keys(days).reduce((a, d) => (d < a ? d : a), today);
  const of = (o, p) => o[p.id] || 0;
  let pick = null;
  for (let day = first; day <= today; day = addDays(day, 1)) {
    const rank = p => of(plays, p) + of(shown, p), last = pick;
    pick = list.filter(p => p !== last || list.length === 1)
      .sort((a, b) => rank(a) - rank(b) || mix(day + a.id) - mix(day + b.id))[0];
    shown[pick.id] = of(shown, pick) + 1;
    if (day < today) for (const p of list) plays[p.id] = of(plays, p) + (days[day]?.games?.[p.id] || 0);
  }
  return { id: pick.id, text: of(plays, pick) ? pick.text : `새 놀이! ${pick.text}` };
}
