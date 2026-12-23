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
  // 중3
  delight: ['깊은 감정', 'heart'], ambitious: ['성격 더 알기', 'people'], assume: ['깊이 생각하기', 'book'], argument: ['의견 나누기', 'chat'], assignment: ['배움의 길', 'school'],
  laboratory: ['과학 실험실', 'star'], organ: ['생명의 비밀', 'heart'], symptom: ['병원에서', 'heart'], ecosystem: ['지구 지키기', 'leaf'], hurricane: ['날씨와 재해', 'sun'],
  galaxy: ['우주 탐험', 'moon'], continent: ['넓은 세계', 'pin'], pedestrian: ['길 위에서', 'car'], innovation: ['새로운 기술', 'bolt'], subscribe: ['인터넷 세상', 'chat'],
  finance: ['돈의 흐름', 'number'], employee: ['일하는 사람들', 'people'], consumer: ['사고팔기', 'star'], lawyer: ['법과 정의', 'book'], politician: ['나라 이끌기', 'people'],
  equality: ['평등한 사회', 'people'], battle: ['전쟁과 평화', 'star'], civilization: ['역사 속으로', 'book'], masterpiece: ['예술의 세계', 'brush'], biography: ['이야기와 책', 'book'],
  journalist: ['뉴스와 방송', 'chat'], cuisine: ['맛의 비밀', 'cup'], apartment: ['집 짓고 살기', 'house'], outfit: ['옷과 멋', 'shirt'], opponent: ['승부의 세계', 'trophy'],
  determination: ['끝까지 해내기', 'trophy'], transform: ['바꾸고 바뀌고', 'bolt'], factor: ['원인과 결과', 'leaf'], nevertheless: ['문장 이어 주기', 'chat'], extremely: ['얼마나 그럴까', 'number'],
  eventually: ['시간의 흐름', 'clock'], massive: ['생김새와 느낌', 'star'], remarkable: ['어떻게 평가할까', 'star'], companion: ['가까운 사이', 'people'], assistance: ['돕는 손길', 'heart'],
  grab: ['손으로 하는 동작', 'bolt'], wander: ['몸을 움직여', 'bolt'], stare: ['보고 듣기', 'chat'], hazard: ['위험할 때', 'bolt'], iron: ['땅속의 보물', 'leaf'],
  electronic: ['기계와 에너지', 'bolt'], calculation: ['수와 도형', 'number'], predator: ['야생의 법칙', 'paw'], cultivate: ['식물과 농사', 'carrot'], inspire: ['꿈과 미래', 'star'],
};
const FALLBACK = ['leaf', 'book', 'star', 'chat', 'bolt', 'heart'];

export function nodeLabel(node, isBasic = true) {
  const t = isBasic && T[node.words[0].key];
  if (t) return { title: t[0], icon: t[1] };
  return { title: node.words.slice(0, 2).map(w => w.en).join(', '), icon: FALLBACK[node.id % FALLBACK.length] };
}
export const TOPIC_KEYS = Object.keys(T);
