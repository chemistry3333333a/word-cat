// to부정사·동명사 자료: 11가지. to·ing 퀴즈(QG)와 to·ing 문장 만들기(BG)가 함께 쓴다(형식은 core/grammar.js)
//   items: [빈칸(___) 문장, 우리말 뜻, 빈칸 말, 이 문장에만 쓰는 틀린 보기 3개]
//   틀린 보기는 그 자리에서 문법이 틀린 모양만 쓴다(To swim is good처럼 맞는 다른 모양은 넣지 않는다)
//   close: 뜻 보기로 함께 내지 않는 비슷한 뜻(‘~하는 것’끼리)
const ING = ['enjoy', 'subject', 'preposition'];
const others = id => ING.filter(x => x !== id);

export const VERBINGS = [
  { id: 'want', meaning: '~하기를 원하다·계획하다', tip: 'want, hope, plan, decide, need, promise 뒤에는 to + 동사원형. 앞으로 할 일을 말할 때 써.', items: [
    ['I want ___ a new bike.', '나는 새 자전거를 사고 싶어.', 'to buy', ['buying', 'buy', 'bought']],
    ['We decided ___ to Jeju.', '우리는 제주도에 가기로 했어.', 'to go', ['going', 'go', 'went']],
    ['She hopes ___ a doctor.', '그녀는 의사가 되기를 바라.', 'to become', ['becoming', 'become', 'became']],
    ['They plan ___ a party.', '그들은 파티를 열 계획이야.', 'to have', ['having', 'have', 'had']],
    ['I need ___ my homework.', '나는 숙제를 끝내야 해.', 'to finish', ['finishing', 'finish', 'finished']],
    ['He promised ___ me.', '그는 나를 돕겠다고 약속했어.', 'to help', ['helping', 'help', 'helped']],
  ] },
  { id: 'enjoy', meaning: '~하는 것을 즐기다·끝내다', tip: 'enjoy, finish, mind, give up, practice, keep 뒤에는 동사-ing. to를 쓰지 않아!', close: others('enjoy'), items: [
    ['I enjoy ___ books.', '나는 책 읽는 걸 즐겨.', 'reading', ['to read', 'read', 'reads']],
    ['Did you finish ___ your room?', '방 청소 다 했니?', 'cleaning', ['to clean', 'clean', 'cleaned']],
    ['She gave up ___ the piano.', '그녀는 피아노 치는 걸 그만뒀어.', 'playing', ['to play', 'play', 'played']],
    ['Do you mind ___ the window?', '창문 좀 열어 주실래요?', 'opening', ['to open', 'open', 'opened']],
    ['I practice ___ English every day.', '나는 매일 영어 말하기를 연습해.', 'speaking', ['to speak', 'speak', 'spoke']],
    ['We kept ___ for an hour.', '우리는 한 시간 동안 계속 걸었어.', 'walking', ['to walk', 'walk', 'walked']],
  ] },
  { id: 'subject', meaning: '~하는 것은 (문장의 주인공)', tip: '문장 맨 앞에서 ‘~하는 것은’이라고 할 땐 동사-ing. Swimming is fun. (동사원형으로 시작하지 않아!)', close: others('subject'), items: [
    ['___ is good for your health.', '수영은 건강에 좋아.', 'swimming', ['swim', 'swims', 'swam']],
    ['___ books is fun.', '책 읽는 것은 재미있어.', 'reading', ['read', 'reads', 'readed']],
    ['___ a diary is a good habit.', '일기 쓰기는 좋은 습관이야.', 'writing', ['write', 'writes', 'wrote']],
    ['___ early is hard for me.', '일찍 일어나는 건 나한테 어려워.', 'getting up', ['get up', 'gets up', 'got up']],
    ['___ new friends is exciting.', '새 친구를 사귀는 건 신나.', 'making', ['make', 'makes', 'made']],
    ['___ English is not easy.', '영어를 배우는 건 쉽지 않아.', 'learning', ['learn', 'learns', 'learned']],
  ] },
  { id: 'purpose', meaning: '~하려고 (목적)', tip: '무엇을 하려고 했는지 말할 땐 to + 동사원형. for buy처럼 for를 쓰지 않아.', items: [
    ['I went to the store ___ milk.', '나는 우유를 사려고 가게에 갔어.', 'to buy', ['buy', 'bought', 'for buy']],
    ['She studies hard ___ the test.', '그녀는 시험에 합격하려고 열심히 공부해.', 'to pass', ['pass', 'passed', 'for pass']],
    ['We got up early ___ the sunrise.', '우리는 해돋이를 보려고 일찍 일어났어.', 'to see', ['see', 'saw', 'for see']],
    ['He saved money ___ a bike.', '그는 자전거를 사려고 돈을 모았어.', 'to buy', ['buy', 'bought', 'for buy']],
    ['I called her ___ sorry.', '나는 미안하다고 말하려고 그녀에게 전화했어.', 'to say', ['say', 'said', 'for say']],
    ['They went to the park ___ soccer.', '그들은 축구를 하려고 공원에 갔어.', 'to play', ['play', 'played', 'for play']],
  ] },
  { id: 'adjective', meaning: '~할 (앞의 말을 꾸밈)', tip: 'something to drink(마실 것)처럼 to + 동사원형이 앞의 말을 꾸며 ‘~할’이 돼.', items: [
    ['I need something ___.', '나는 마실 것이 필요해.', 'to drink', ['drinking', 'drink', 'drank']],
    ['I have a lot of homework ___.', '나는 할 숙제가 많아.', 'to do', ['doing', 'do', 'did']],
    ['It is time ___ to bed.', '잘 시간이야.', 'to go', ['going', 'go', 'went']],
    ['Do you have anything ___?', '먹을 것 좀 있어?', 'to eat', ['eating', 'eat', 'ate']],
    ['There are many places ___ in Seoul.', '서울에는 가 볼 곳이 많아.', 'to visit', ['visiting', 'visit', 'visited']],
    ['I have no time ___ TV.', '나는 TV 볼 시간이 없어.', 'to watch', ['watching', 'watch', 'watched']],
  ] },
  { id: 'emotion', meaning: '~해서 (기분의 이유)', tip: 'glad, happy, sad, sorry, surprised 뒤의 to + 동사원형 = ~해서 (기쁘다, 슬프다…)', items: [
    ['I am glad ___ you.', '너를 만나서 기뻐.', 'to meet', ['meeting', 'meet', 'met']],
    ['She was sad ___ the news.', '그녀는 그 소식을 듣고 슬펐어.', 'to hear', ['hearing', 'hear', 'heard']],
    ['We were happy ___ the game.', '우리는 경기에 이겨서 기뻤어.', 'to win', ['winning', 'win', 'won']],
    ['I was shocked ___ the price.', '나는 가격을 보고 깜짝 놀랐어.', 'to see', ['seeing', 'see', 'saw']],
    ['He was surprised ___ a snake.', '그는 뱀을 보고 놀랐어.', 'to see', ['seeing', 'see', 'saw']],
    ['I am excited ___ to the zoo.', '동물원에 가게 돼서 신나.', 'to go', ['going', 'go', 'went']],
  ] },
  { id: 'preposition', meaning: '~하는 것 (전치사 뒤)', tip: 'at, in, for, of, before, without 같은 전치사 뒤에는 동사-ing. good at swimming', close: others('preposition'), items: [
    ['I am good at ___.', '나는 수영을 잘해.', 'swimming', ['swim', 'to swim', 'swam']],
    ['She is interested in ___.', '그녀는 그림 그리기에 관심이 있어.', 'drawing', ['draw', 'to draw', 'drew']],
    ['Thank you for ___ me.', '도와줘서 고마워.', 'helping', ['help', 'to help', 'helped']],
    ['Wash your hands before ___.', '먹기 전에 손을 씻어.', 'eating', ['eat', 'to eat', 'ate']],
    ['He left without ___ goodbye.', '그는 인사도 없이 떠났어.', 'saying', ['say', 'to say', 'said']],
    ['I am afraid of ___ alone.', '나는 혼자 있는 게 무서워.', 'being', ['be', 'to be', 'was']],
  ] },
  { id: 'howto', meaning: '~하는 방법', tip: 'how to + 동사원형 = ~하는 방법. I know how to swim. (나는 수영하는 법을 알아)', items: [
    ["I don't know how ___.", '나는 수영하는 법을 몰라.', 'to swim', ['swimming', 'swim', 'swam']],
    ['Can you show me how ___ this?', '이거 어떻게 쓰는지 보여 줄래?', 'to use', ['using', 'use', 'used']],
    ['She taught me how ___ a cake.', '그녀가 케이크 만드는 법을 가르쳐 줬어.', 'to make', ['making', 'make', 'made']],
    ['Do you know how ___ the guitar?', '기타 치는 법 알아?', 'to play', ['playing', 'play', 'played']],
    ['I learned how ___ a bike.', '나는 자전거 타는 법을 배웠어.', 'to ride', ['riding', 'ride', 'rode']],
    ['Tell me how ___ to the station.', '역에 가는 법을 알려 줘.', 'to get', ['getting', 'get', 'got']],
  ] },
  { id: 'stop', meaning: '~하던 것을 멈추다', tip: 'stop + 동사-ing = 하던 것을 멈추다. Stop talking! (그만 떠들어!)', items: [
    ['Please stop ___ noise.', '시끄럽게 좀 하지 마.', 'making', ['make', 'made', 'makes']],
    ['The baby stopped ___.', '아기가 울음을 그쳤어.', 'crying', ['cry', 'cried', 'cries']],
    ['It stopped ___ in the afternoon.', '오후에 비가 그쳤어.', 'raining', ['rain', 'rained', 'rains']],
    ['Stop ___ games and go to bed.', '게임 그만하고 자.', 'playing', ['play', 'played', 'plays']],
    ['He stopped ___ junk food.', '그는 정크푸드 먹는 걸 끊었어.', 'eating', ['eat', 'ate', 'eats']],
    ['We stopped ___ when the teacher came in.', '선생님이 들어오시자 우리는 떠들던 걸 멈췄어.', 'talking', ['talk', 'talked', 'talks']],
  ] },
  { id: 'too', meaning: '너무 ~해서 ~할 수 없는', tip: 'too + 형용사 + to + 동사원형 = 너무 ~해서 ~할 수 없어. too tired to walk', items: [
    ['I am too tired ___.', '나는 너무 피곤해서 걸을 수 없어.', 'to walk', ['walking', 'walk', 'walked']],
    ['The box is too heavy ___.', '상자가 너무 무거워서 들 수 없어.', 'to lift', ['lifting', 'lift', 'lifted']],
    ['It is too cold ___ outside.', '너무 추워서 밖에서 놀 수 없어.', 'to play', ['playing', 'play', 'played']],
    ['He is too young ___ this movie.', '그는 너무 어려서 이 영화를 볼 수 없어.', 'to watch', ['watching', 'watch', 'watched']],
    ['The soup is too hot ___.', '수프가 너무 뜨거워서 먹을 수 없어.', 'to eat', ['eating', 'eat', 'ate']],
    ['I was too sleepy ___ my homework.', '나는 너무 졸려서 숙제를 할 수 없었어.', 'to do', ['doing', 'do', 'did']],
  ] },
  { id: 'goplay', meaning: '~하러 가다 (놀이·활동)', tip: 'go + 동사-ing = ~하러 가다. go swimming, go shopping, go camping', items: [
    ["Let's go ___ this weekend.", '이번 주말에 캠핑 가자.', 'camping', ['camp', 'camped', 'camps']],
    ['My mom went ___ yesterday.', '엄마는 어제 쇼핑하러 가셨어.', 'shopping', ['shop', 'shoped', 'shops']],
    ['We go ___ in the river.', '우리는 강에 낚시하러 가.', 'fishing', ['fish', 'fished', 'fishes']],
    ['They went ___ in winter.', '그들은 겨울에 스키 타러 갔어.', 'skiing', ['ski', 'skied', 'skis']],
    ['Do you want to go ___?', '수영하러 갈래?', 'swimming', ['swim', 'swam', 'swims']],
    ['He goes ___ every morning.', '그는 매일 아침 조깅하러 가.', 'jogging', ['jog', 'jogged', 'jogs']],
  ] },
];

// 문장 만들기에 섞는 한 단어 조각 후보(틀린 보기 조각이 모자랄 때)
export const VERBING_DECOYS = ['to', 'for', 'will', 'can', 'did', 'is'];
