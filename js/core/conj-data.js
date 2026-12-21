// 접속사 자료: 11가지. 접속사 퀴즈(QJ)와 접속사 문장 만들기(BJ)가 함께 쓴다(형식은 core/grammar.js)
//   items: [빈칸(___) 문장, 우리말 뜻, 빈칸 말, 이 문장에만 쓰는 틀린 보기 3개]
//   틀린 보기는 우리말 뜻과 맞지 않거나 그 자리에 올 수 없는 말만 쓴다(when ↔ if처럼 둘 다 되는 말은 넣지 않는다)
//   close: 뜻 보기로 함께 내지 않는 비슷한 뜻(때를 나타내는 when·while)
export const CONJS = [
  { id: 'and', meaning: '그리고 (덧붙이기)', tip: 'and = 그리고, ~와. 비슷한 것끼리 이어 줘.', items: [
    ['I like apples ___ bananas.', '나는 사과와 바나나를 좋아해.', 'and', ['but', 'because', 'so']],
    ['She is kind ___ smart.', '그녀는 친절하고 똑똑해.', 'and', ['but', 'because', 'if']],
    ['I washed my face ___ brushed my teeth.', '나는 세수하고 이를 닦았어.', 'and', ['but', 'because', 'if']],
    ['Tom ___ I are best friends.', '톰과 나는 가장 친한 친구야.', 'and', ['but', 'or', 'so']],
    ['We sang ___ danced at the party.', '우리는 파티에서 노래하고 춤췄어.', 'and', ['but', 'because', 'if']],
    ['It is cold ___ windy today.', '오늘은 춥고 바람이 불어.', 'and', ['but', 'because', 'so']],
  ] },
  { id: 'but', meaning: '하지만 (반대)', tip: 'but = 하지만, 그런데. 앞과 반대되는 말을 이어 줘.', items: [
    ['I like dogs, ___ my sister likes cats.', '나는 개를 좋아하지만 언니는 고양이를 좋아해.', 'but', ['so', 'because', 'or']],
    ['The bag is small, ___ it is heavy.', '가방은 작지만 무거워.', 'but', ['so', 'because', 'if']],
    ['He is rich, ___ he is not happy.', '그는 부자지만 행복하지 않아.', 'but', ['so', 'because', 'if']],
    ['I studied hard, ___ I failed the test.', '열심히 공부했지만 시험에 떨어졌어.', 'but', ['so', 'because', 'if']],
    ['It was sunny, ___ it was cold.', '날씨는 맑았지만 추웠어.', 'but', ['so', 'because', 'or']],
    ['She is young, ___ she is very wise.', '그녀는 어리지만 아주 지혜로워.', 'but', ['so', 'because', 'or']],
  ] },
  { id: 'or', meaning: '또는 (둘 중 고르기)', tip: 'or = 또는, 아니면. 둘 중에 하나를 고를 때 써.', items: [
    ['Do you want milk ___ juice?', '우유 줄까, 주스 줄까?', 'or', ['but', 'so', 'because']],
    ['Is it a cat ___ a dog?', '그건 고양이야, 개야?', 'or', ['but', 'so', 'because']],
    ['We can walk ___ take a bus.', '우리는 걷거나 버스를 탈 수 있어.', 'or', ['but', 'so', 'because']],
    ['Which do you like, red ___ blue?', '빨강과 파랑 중 어느 게 좋아?', 'or', ['but', 'so', 'because']],
    ['You can stay here ___ go home.', '여기 있어도 되고 집에 가도 돼.', 'or', ['but', 'so', 'because']],
    ['Is your birthday in May ___ June?', '네 생일은 5월이야, 6월이야?', 'or', ['but', 'so', 'because']],
  ] },
  { id: 'so', meaning: '그래서 (결과)', tip: 'so = 그래서. 앞에 이유, 뒤에 결과가 와. (피곤했어, 그래서 잤어)', items: [
    ['I was tired, ___ I went to bed early.', '피곤해서 일찍 잤어.', 'so', ['but', 'or', 'because']],
    ['It was raining, ___ we stayed home.', '비가 와서 우리는 집에 있었어.', 'so', ['but', 'or', 'because']],
    ['I was hungry, ___ I ate some bread.', '배가 고파서 빵을 좀 먹었어.', 'so', ['but', 'or', 'if']],
    ['The movie was boring, ___ I fell asleep.', '영화가 지루해서 잠들었어.', 'so', ['but', 'or', 'if']],
    ["He was sick, ___ he didn't go to school.", '그는 아파서 학교에 안 갔어.', 'so', ['but', 'or', 'if']],
    ['It was hot, ___ we opened the window.', '더워서 우리는 창문을 열었어.', 'so', ['but', 'or', 'if']],
  ] },
  { id: 'because', meaning: '왜냐하면 (이유)', tip: 'because = ~때문에. 뒤에 이유가 와. so와 반대로 결과가 앞, 이유가 뒤!', items: [
    ['I went to bed early ___ I was tired.', '피곤했기 때문에 일찍 잤어.', 'because', ['so', 'but', 'or']],
    ['She is happy ___ she got a present.', '그녀는 선물을 받아서 기뻐.', 'because', ['so', 'but', 'or']],
    ['We stayed home ___ it was raining.', '비가 왔기 때문에 우리는 집에 있었어.', 'because', ['so', 'but', 'or']],
    ['I like him ___ he is funny.', '그는 재미있어서 좋아.', 'because', ['so', 'but', 'or']],
    ['He was late ___ he missed the bus.', '그는 버스를 놓쳐서 늦었어.', 'because', ['so', 'but', 'or']],
    ["I can't go out ___ I have homework.", '숙제가 있어서 나갈 수 없어.', 'because', ['so', 'but', 'or']],
  ] },
  { id: 'when', meaning: '~할 때 (그때)', tip: 'when = ~할 때. 어떤 일이 일어난 그때를 말해.', close: ['while'], items: [
    ['___ I was young, I lived in Busan.', '어렸을 때 나는 부산에 살았어.', 'when', ['so', 'but', 'or']],
    ['I was sleeping ___ you called.', '네가 전화했을 때 나는 자고 있었어.', 'when', ['so', 'but', 'or']],
    ['Be careful ___ you cross the street.', '길을 건널 때 조심해.', 'when', ['so', 'but', 'or']],
    ['___ I came home, Mom was cooking.', '내가 집에 왔을 때 엄마는 요리하고 계셨어.', 'when', ['so', 'but', 'or']],
    ['I feel happy ___ I see my dog.', '우리 개를 볼 때 나는 행복해.', 'when', ['so', 'but', 'or']],
    ['___ she saw me, she smiled.', '그녀는 나를 봤을 때 웃었어.', 'when', ['so', 'but', 'or']],
  ] },
  { id: 'if', meaning: '만약 ~하면 (조건)', tip: 'if = 만약 ~하면. if 뒤에는 앞으로의 일도 현재로 써. (If it rains tomorrow)', items: [
    ['___ it rains tomorrow, we will stay home.', '내일 비가 오면 우리는 집에 있을 거야.', 'if', ['so', 'but', 'or']],
    ["You will be late ___ you don't hurry.", '서두르지 않으면 늦을 거야.', 'if', ['so', 'but', 'or']],
    ['___ you are hungry, eat this.', '배고프면 이거 먹어.', 'if', ['so', 'but', 'or']],
    ['I will help you ___ you need me.', '내가 필요하면 도와줄게.', 'if', ['so', 'but', 'or']],
    ['___ you study hard, you will pass.', '열심히 공부하면 합격할 거야.', 'if', ['so', 'but', 'or']],
    ['We can go out ___ the rain stops.', '비가 그치면 나갈 수 있어.', 'if', ['so', 'but', 'or']],
  ] },
  { id: 'before', meaning: '~하기 전에', tip: 'before = ~하기 전에. after(~한 후에)와 반대야.', items: [
    ['Wash your hands ___ you eat.', '먹기 전에 손을 씻어.', 'before', ['after', 'so', 'but']],
    ['Brush your teeth ___ you go to bed.', '자기 전에 이를 닦아.', 'before', ['after', 'so', 'but']],
    ['I did my homework ___ I watched TV.', '나는 TV를 보기 전에 숙제를 했어.', 'before', ['after', 'so', 'but']],
    ['Look both ways ___ you cross the road.', '길을 건너기 전에 양쪽을 살펴.', 'before', ['after', 'so', 'but']],
    ['She got up ___ the sun rose.', '그녀는 해가 뜨기 전에 일어났어.', 'before', ['after', 'so', 'but']],
    ['Knock ___ you come in.', '들어오기 전에 노크해.', 'before', ['after', 'so', 'but']],
  ] },
  { id: 'after', meaning: '~한 후에', tip: 'after = ~한 후에. before(~하기 전에)와 반대야.', items: [
    ['I take a shower ___ I exercise.', '나는 운동한 후에 샤워를 해.', 'after', ['before', 'so', 'but']],
    ['We went out ___ the rain stopped.', '비가 그친 후에 우리는 나갔어.', 'after', ['before', 'so', 'but']],
    ['___ school ends, I go to the library.', '학교가 끝난 후에 나는 도서관에 가.', 'after', ['before', 'so', 'but']],
    ['He felt better ___ he took the medicine.', '그는 약을 먹은 후에 나아졌어.', 'after', ['before', 'so', 'but']],
    ["Let's play ___ we finish lunch.", '점심을 다 먹은 후에 놀자.', 'after', ['before', 'so', 'but']],
    ['Clean up ___ you play.', '놀고 난 후에 정리해.', 'after', ['before', 'so', 'but']],
  ] },
  { id: 'that', meaning: '~라고, ~라는 것 (생각·말의 내용)', tip: 'think, know, say, hope 뒤의 that = ~라고. I think that she is right. (그녀가 옳다고 생각해)', items: [
    ['I think ___ she is right.', '나는 그녀가 옳다고 생각해.', 'that', ['what', 'because', 'so']],
    ['I know ___ you are busy.', '네가 바쁜 거 알아.', 'that', ['what', 'because', 'but']],
    ['He said ___ he was sick.', '그는 아프다고 말했어.', 'that', ['what', 'so', 'but']],
    ['I hope ___ you get well soon.', '네가 빨리 낫기를 바라.', 'that', ['what', 'so', 'but']],
    ['Do you know ___ Tom moved?', '톰이 이사 간 거 알아?', 'that', ['because', 'so', 'but']],
    ['I believe ___ we can win.', '우리가 이길 수 있다고 믿어.', 'that', ['what', 'so', 'but']],
  ] },
  { id: 'while', meaning: '~하는 동안', tip: 'while = ~하는 동안. 두 일이 같은 시간에 이어질 때 써.', close: ['when'], items: [
    ['I listen to music ___ I study.', '나는 공부하는 동안 음악을 들어.', 'while', ['so', 'but', 'or']],
    ["Don't talk ___ you are eating.", '먹는 동안에는 말하지 마.', 'while', ['so', 'but', 'or']],
    ['She called ___ I was out.', '내가 나가 있는 동안 그녀가 전화했어.', 'while', ['so', 'but', 'or']],
    ['My dog sleeps ___ I am at school.', '내가 학교에 있는 동안 우리 개는 자.', 'while', ['so', 'but', 'or']],
    ['I read a book ___ I waited.', '기다리는 동안 책을 읽었어.', 'while', ['so', 'but', 'or']],
    ['Someone came ___ we were having dinner.', '우리가 저녁을 먹는 동안 누가 왔어.', 'while', ['so', 'but', 'or']],
  ] },
];

// 문장 만들기에 섞는 한 단어 조각 후보(틀린 보기 조각이 모자랄 때)
export const CONJ_DECOYS = ['but', 'so', 'or', 'because', 'if'];
