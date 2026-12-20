// 기본 단어장 칸 이름: '칸의 첫 단어' → [이름, 아이콘]. 없으면 첫 두 단어를 이름으로 쓴다.
const T = {
  apple: ['과일과 채소', 'apple'], carrot: ['매일 먹는 음식', 'carrot'], candy: ['간식과 동물', 'cup'], rabbit: ['농장과 동물원', 'paw'],
  elephant: ['야생 동물', 'paw'], butterfly: ['우리 가족', 'people'], uncle: ['얼굴', 'people'], hair: ['우리 몸', 'heart'],
  student: ['교실', 'school'], paper: ['학용품과 과목', 'book'], gym: ['색깔', 'brush'], gray: ['숫자 1~8', 'number'],
  nine: ['요일', 'clock'], day: ['하루와 시간', 'clock'], night: ['계절', 'sun'], windy: ['날씨와 하늘', 'sun'],
  rain: ['자연', 'leaf'], home: ['집', 'house'], computer: ['옷', 'shirt'], sock: ['옷과 놀이', 'ball'],
  baseball: ['운동과 악기', 'ball'], train: ['탈것과 장소', 'car'], farm: ['움직이기', 'bolt'], jump: ['신나는 활동', 'bolt'],
  see: ['보고 말하기', 'chat'], answer: ['생각과 마음', 'heart'], open: ['매일 하는 일', 'house'], give: ['크기', 'star'],
  fast: ['기분', 'heart'], new: ['모습', 'star'], dirty: ['인사', 'chat'], sorry: ['생일 파티', 'star'],
  breakfast: ['식사와 직업', 'cup'], girl: ['사람과 음식', 'people'], toast: ['디저트와 음료', 'cup'], popcorn: ['과일과 몸', 'apple'],
  thumb: ['손끝에서 발끝까지', 'heart'], muscle: ['가족 더 알기', 'people'], playground: ['학교생활', 'school'], kangaroo: ['동물 친구들', 'paw'],
  rooster: ['새와 집 안', 'paw'], ceiling: ['집 안 물건', 'house'], carpet: ['집과 날씨', 'house'], frost: ['요리하기', 'cup'],
  sweep: ['몸으로 하는 일', 'bolt'], stretch: ['여러 가지 동작', 'bolt'], bark: ['소리와 느낌', 'chat'], shiny: ['모양', 'star'],
  midnight: ['시간과 달', 'clock'], june: ['달과 장소', 'clock'],
  first: ['순서와 방향', 'pin'], near: ['위치', 'pin'], museum: ['동네 장소', 'pin'], village: ['나라와 직업', 'people'],
  vet: ['직업과 취미', 'people'], balloon: ['야외 활동', 'ball'], headache: ['건강', 'heart'], vegetable: ['음식 재료', 'carrot'],
  'ice cream': ['맛', 'cup'], sleepy: ['여러 가지 감정', 'heart'], glad: ['멋진 것들', 'star'], important: ['성격', 'star'],
  expensive: ['반대말 1', 'star'], high: ['반대말 2', 'star'], empty: ['상태', 'star'], usually: ['얼마나 자주', 'clock'],
  well: ['말 꾸미기', 'chat'], slowly: ['이어 주는 말', 'chat'], travel: ['여행', 'car'], throw: ['이기고 배우기', 'trophy'],
  understand: ['생각하기', 'book'], taste: ['손으로 하는 일', 'brush'], grow: ['만들고 쓰기', 'brush'], share: ['함께하기', 'people'],
  problem: ['글과 행사', 'book'], holiday: ['휴일', 'sun'], bottle: ['식탁과 욕실', 'cup'], lamp: ['집과 이웃', 'house'],
  kid: ['동화 나라', 'star'], turtle: ['숲속 동물', 'paw'], forest: ['자연 풍경', 'leaf'], air: ['하늘과 우주', 'moon'],
};
const FALLBACK = ['leaf', 'book', 'star', 'chat', 'bolt', 'heart'];

export function nodeLabel(node, isBasic = true) {
  const t = isBasic && T[node.words[0].key];
  if (t) return { title: t[0], icon: t[1] };
  return { title: node.words.slice(0, 2).map(w => w.en).join(', '), icon: FALLBACK[node.id % FALLBACK.length] };
}
export const TOPIC_KEYS = Object.keys(T);
