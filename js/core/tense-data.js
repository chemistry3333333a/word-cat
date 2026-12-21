// 시제 자료: 11가지. 시제 퀴즈(QT)와 시제 문장 만들기(BT)가 함께 쓴다(형식은 core/grammar.js)
//   items: [빈칸(___) 문장, 우리말 뜻, 빈칸 말, 이 문장에만 쓰는 틀린 보기 3개]
//   틀린 보기는 문법이 틀리거나(play ← She), 문장의 때(yesterday, now…)와 맞지 않는 모양만 쓴다
//   → 다른 시제로도 말이 되는 모양(She played every day 같은)은 넣지 않는다
//   close: 뜻 보기로 함께 내지 않는 비슷한 뜻(will ↔ be going to)
export const TENSES = [
  { id: 'present', meaning: '늘 하는 일 (현재)', tip: '매일, 보통 하는 일은 현재. he·she·it 뒤에는 동사에 -s를 붙여! (She plays)', items: [
    ['She ___ the piano every day.', '그녀는 매일 피아노를 쳐.', 'plays', ['play', 'playing', 'is play']],
    ['My dad ___ coffee every morning.', '아빠는 매일 아침 커피를 드셔.', 'drinks', ['drink', 'drinking', 'is drink']],
    ['I ___ to school by bus.', '나는 버스로 학교에 가.', 'go', ['goes', 'going', 'am go']],
    ['The sun ___ in the east.', '해는 동쪽에서 떠.', 'rises', ['rise', 'rising', 'is rise']],
    ['We usually ___ lunch at noon.', '우리는 보통 정오에 점심을 먹어.', 'eat', ['eats', 'eating', 'are eat']],
    ['He ___ TV on weekends.', '그는 주말에 TV를 봐.', 'watches', ['watch', 'watchs', 'watching']],
  ] },
  { id: 'progressive', meaning: '지금 하고 있는 일 (현재진행)', tip: 'now, Look!, Listen!처럼 지금 하는 중이면 am·is·are + 동사-ing.', items: [
    ['Look! It ___ outside.', '봐! 밖에 눈이 오고 있어.', 'is snowing', ['snows', 'snowing', 'is snow']],
    ['I ___ a book right now.', '나는 지금 책을 읽고 있어.', 'am reading', ['reading', 'is reading', 'am read']],
    ['Listen! Someone ___ at the door.', '들어 봐! 누가 문을 두드리고 있어.', 'is knocking', ['knocking', 'are knocking', 'is knock']],
    ['They ___ soccer in the park now.', '그들은 지금 공원에서 축구를 하고 있어.', 'are playing', ['is playing', 'playing', 'are play']],
    ['She ___ a picture at the moment.', '그녀는 지금 그림을 그리고 있어.', 'is drawing', ['draws', 'drawing', 'are drawing']],
    ['Be quiet! The baby ___.', '조용히 해! 아기가 자고 있어.', 'is sleeping', ['sleeping', 'are sleeping', 'is sleep']],
  ] },
  { id: 'past', meaning: '이미 끝난 일 (과거)', tip: 'yesterday, last ~, ~ ago가 있으면 과거. 보통 -ed를 붙이지만 go → went처럼 모양이 바뀌는 동사도 있어.', items: [
    ['I ___ soccer yesterday.', '나는 어제 축구를 했어.', 'played', ['play', 'plays', 'will play']],
    ['We ___ to Busan last summer.', '우리는 지난여름에 부산에 갔어.', 'went', ['go', 'goed', 'will go']],
    ['She ___ a letter two days ago.', '그녀는 이틀 전에 편지를 썼어.', 'wrote', ['writes', 'writed', 'will write']],
    ['My mom ___ cookies last night.', '엄마가 어젯밤에 쿠키를 만들었어.', 'made', ['makes', 'maked', 'make']],
    ['I ___ a strange dream last night.', '어젯밤에 이상한 꿈을 꿨어.', 'had', ['have', 'haved', 'has']],
    ['They ___ a movie last Saturday.', '그들은 지난 토요일에 영화를 봤어.', 'watched', ['watch', 'watches', 'will watch']],
  ] },
  { id: 'pastprog', meaning: '그때 하고 있던 일 (과거진행)', tip: '지난 어느 때에 하는 중이었으면 was·were + 동사-ing. at that time, when ~과 자주 써.', items: [
    ['I ___ TV at eight last night.', '어젯밤 8시에 나는 TV를 보고 있었어.', 'was watching', ['am watching', 'were watching', 'watching']],
    ['They ___ basketball at that time.', '그때 그들은 농구를 하고 있었어.', 'were playing', ['was playing', 'are playing', 'playing']],
    ['She ___ when I called her.', '내가 전화했을 때 그녀는 자고 있었어.', 'was sleeping', ['is sleeping', 'were sleeping', 'sleeping']],
    ['We ___ dinner when the phone rang.', '전화가 울렸을 때 우리는 저녁을 먹고 있었어.', 'were eating', ['are eating', 'was eating', 'eating']],
    ['It ___ hard all day yesterday.', '어제는 하루 종일 비가 세차게 내리고 있었어.', 'was raining', ['is raining', 'were raining', 'raining']],
    ['At seven this morning, Dad ___ the car.', '오늘 아침 7시에 아빠는 세차를 하고 있었어.', 'was washing', ['is washing', 'were washing', 'washing']],
  ] },
  { id: 'will', meaning: '앞으로 할 일 (미래)', tip: 'tomorrow, next ~, soon처럼 앞으로의 일은 will + 동사원형. will 뒤에는 -s, -ed, -ing를 붙이지 않아.', close: ['goingto'], items: [
    ['I ___ you tomorrow.', '내일 너에게 전화할게.', 'will call', ['called', 'will calls', 'will calling']],
    ['It ___ sunny tomorrow.', '내일은 화창할 거야.', 'will be', ['was', 'will is', 'be']],
    ['She ___ thirteen next year.', '그녀는 내년에 열세 살이 돼.', 'will be', ['was', 'will is', 'be']],
    ['We ___ the game next week.', '우리는 다음 주에 그 경기를 볼 거야.', 'will watch', ['watched', 'will watching', 'will watches']],
    ["Don't worry. I ___ you.", '걱정 마. 내가 도와줄게.', 'will help', ['helped', 'will helps', 'will helping']],
    ['He ___ back soon.', '그는 곧 돌아올 거야.', 'will come', ['came', 'will comes', 'will came']],
  ] },
  { id: 'goingto', meaning: '하기로 한 계획 (예정)', tip: '이미 계획한 일은 am·is·are + going to + 동사원형. I am going to visit ~ = ~에 갈 거야.', close: ['will'], items: [
    ['I ___ visit my grandma this weekend.', '이번 주말에 할머니 댁에 갈 거야.', 'am going to', ['is going to', 'going to', 'am go to']],
    ['We ___ have a party tomorrow.', '우리는 내일 파티를 할 거야.', 'are going to', ['is going to', 'going to', 'are go to']],
    ['She ___ learn swimming this summer.', '그녀는 이번 여름에 수영을 배울 거야.', 'is going to', ['are going to', 'going to', 'is go to']],
    ['They ___ move to Seoul next month.', '그들은 다음 달에 서울로 이사할 거야.', 'are going to', ['is going to', 'going to', 'are going']],
    ['He ___ buy a new phone.', '그는 새 휴대폰을 살 거야.', 'is going to', ['are going to', 'going to', 'is go to']],
    ['I ___ study harder next year.', '나는 내년에 더 열심히 공부할 거야.', 'am going to', ['are going to', 'going to', 'am go to']],
  ] },
  { id: 'dont', meaning: '평소에 하지 않는 일 (현재 부정)', tip: "평소 안 하는 일은 don't + 동사원형. he·she·it이면 doesn't + 동사원형. doesn't 뒤에는 -s를 붙이지 않아!", items: [
    ['I ___ coffee.', '나는 커피를 안 마셔.', "don't drink", ["doesn't drink", "don't drinks", 'not drink']],
    ['She ___ spicy food.', '그녀는 매운 음식을 좋아하지 않아.', "doesn't like", ["don't like", "doesn't likes", 'not likes']],
    ['My cat ___ water.', '우리 고양이는 물을 싫어해.', "doesn't like", ["don't like", "doesn't likes", "isn't like"]],
    ['We ___ to school on Sundays.', '우리는 일요일에 학교에 안 가.', "don't go", ["doesn't go", "don't goes", "aren't go"]],
    ['He ___ meat.', '그는 고기를 안 먹어.', "doesn't eat", ["don't eat", "doesn't eats", "isn't eat"]],
    ['They ___ English at home.', '그들은 집에서 영어를 쓰지 않아.', "don't speak", ["doesn't speak", "don't speaks", "aren't speak"]],
  ] },
  { id: 'didnt', meaning: '하지 않은 일 (과거 부정)', tip: "지난 일을 안 했으면 didn't + 동사원형. didn't 뒤에 과거형(-ed)을 쓰지 않아!", items: [
    ['I ___ breakfast this morning.', '오늘 아침에 아침밥을 안 먹었어.', "didn't eat", ["didn't ate", "don't eat", "wasn't eat"]],
    ['She ___ her homework yesterday.', '그녀는 어제 숙제를 안 했어.', "didn't do", ["didn't did", "doesn't do", "wasn't do"]],
    ['We ___ TV last night.', '우리는 어젯밤에 TV를 안 봤어.', "didn't watch", ["didn't watched", "don't watch", "weren't watch"]],
    ['He ___ to the party last Friday.', '그는 지난 금요일 파티에 안 왔어.', "didn't come", ["didn't came", "doesn't come", "wasn't come"]],
    ['I ___ well last night.', '어젯밤에 잠을 잘 못 잤어.', "didn't sleep", ["didn't slept", "don't sleep", "wasn't sleep"]],
    ['They ___ the answer yesterday.', '그들은 어제 답을 몰랐어.', "didn't know", ["didn't knew", "don't know", "weren't know"]],
  ] },
  { id: 'didq', meaning: '~했니? (과거 질문)', tip: '지난 일을 물을 땐 Did + 누가 + 동사원형 ~? 지금 일을 물을 땐 Do·Does를 써.', items: [
    ['___ you finish your homework yesterday?', '어제 숙제 다 했니?', 'did', ['do', 'does', 'were']],
    ['___ she call you last night?', '그녀가 어젯밤에 너한테 전화했니?', 'did', ['does', 'do', 'was']],
    ['___ they win the game last week?', '그들이 지난주에 경기에서 이겼니?', 'did', ['do', 'does', 'were']],
    ['___ he go to school yesterday?', '그는 어제 학교에 갔니?', 'did', ['does', 'do', 'was']],
    ['___ you see the movie last Sunday?', '지난 일요일에 그 영화 봤니?', 'did', ['do', 'does', 'were']],
    ['___ it snow a lot last winter?', '지난겨울에 눈이 많이 왔니?', 'did', ['does', 'do', 'was']],
  ] },
  { id: 'experience', meaning: '해 본 적 있는 일 (경험)', tip: 'have·has + 과거분사 = ~해 본 적 있어. ever, never, before, ~ times와 자주 써. he·she·it이면 has.', items: [
    ['I ___ to Jeju before.', '나는 전에 제주도에 가 본 적이 있어.', 'have been', ['have went', 'has been', 'am been']],
    ['She ___ a horse twice.', '그녀는 말을 두 번 타 본 적이 있어.', 'has ridden', ['has rode', 'have ridden', 'has ride']],
    ['I ___ that movie three times.', '나는 그 영화를 세 번 봤어.', 'have seen', ['have saw', 'has seen', 'have see']],
    ['He ___ sushi before.', '그는 전에 초밥을 먹어 본 적이 있어.', 'has eaten', ['has ate', 'have eaten', 'has eat']],
    ['Have you ever ___ a ghost?', '유령을 본 적 있니?', 'seen', ['saw', 'see', 'seeing']],
    ['I have never ___ a snake.', '나는 뱀을 만져 본 적이 없어.', 'touched', ['touch', 'touching', 'touches']],
  ] },
  { id: 'continue', meaning: '전부터 지금까지 쭉 (계속)', tip: 'have·has + 과거분사 + for(~ 동안) / since(~부터) = 전부터 지금까지 쭉 ~해 왔어.', items: [
    ['I ___ here for three years.', '나는 3년째 여기 살고 있어.', 'have lived', ['has lived', 'have live', 'am live']],
    ['She ___ sick since Monday.', '그녀는 월요일부터 쭉 아팠어.', 'has been', ['have been', 'is been', 'has be']],
    ['We ___ each other for five years.', '우리는 5년째 알고 지내.', 'have known', ['has known', 'have knew', 'are know']],
    ['He ___ the piano since he was six.', '그는 여섯 살 때부터 피아노를 쳐 왔어.', 'has played', ['have played', 'has play', 'is played']],
    ['My dog ___ with us for ten years.', '우리 개는 10년째 우리와 살고 있어.', 'has lived', ['have lived', 'has live', 'is lived']],
    ['I ___ English since 2020.', '나는 2020년부터 영어를 공부해 왔어.', 'have studied', ['has studied', 'have study', 'am studied']],
  ] },
];

// 문장 만들기에 섞는 한 단어 조각 후보(틀린 보기 조각이 모자랄 때)
export const TENSE_DECOYS = ['is', 'are', 'was', 'were', 'will', 'did', 'does', 'do', 'has', 'have', 'been', 'going'];
