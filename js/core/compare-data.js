// 비교급·최상급 자료: 11가지. 비교급 퀴즈(QC)와 비교급 문장 만들기(BC)가 함께 쓴다(형식은 core/grammar.js)
//   items: [빈칸(___) 문장, 우리말 뜻, 빈칸 말, 이 문장에만 쓰는 틀린 보기 3개]
//   close: 뜻 보기로 함께 내지 않는 비슷한 뜻(‘더 ~한’끼리, ‘가장 ~한’끼리)
const MORE = ['er', 'ier', 'more', 'irregular'];
const MOST = ['est', 'most', 'oneofthe'];
const others = (group, id) => group.filter(x => x !== id);

export const COMPARES = [
  { id: 'er', meaning: '더 ~한 (짧은 말)', tip: '두 개를 비교할 땐 짧은 말 끝에 -er + than. tall → taller than', close: others(MORE, 'er'), items: [
    ['Tom is ___ than me.', '톰은 나보다 키가 커.', 'taller', ['tall', 'more tall', 'tallest']],
    ['A train is ___ than a bus.', '기차는 버스보다 빨라.', 'faster', ['fast', 'more fast', 'fastest']],
    ['My room is ___ than yours.', '내 방은 네 방보다 작아.', 'smaller', ['small', 'more small', 'smallest']],
    ['Winter is ___ than fall.', '겨울은 가을보다 추워.', 'colder', ['cold', 'more cold', 'coldest']],
    ['This rope is ___ than that one.', '이 밧줄은 저것보다 길어.', 'longer', ['long', 'more long', 'longest']],
    ['My dad is ___ than my mom.', '아빠는 엄마보다 나이가 많아.', 'older', ['old', 'more old', 'oldest']],
  ] },
  { id: 'ier', meaning: '더 ~한 (끝 모양이 바뀌는 말)', tip: 'big → bigger처럼 끝 글자를 한 번 더 쓰거나, easy → easier처럼 y를 i로 바꾸고 -er.', close: others(MORE, 'ier'), items: [
    ['An elephant is ___ than a dog.', '코끼리는 개보다 커.', 'bigger', ['biger', 'more big', 'biggest']],
    ['Today is ___ than yesterday.', '오늘은 어제보다 더워.', 'hotter', ['hoter', 'more hot', 'hottest']],
    ['Math is ___ than science for me.', '나한테는 수학이 과학보다 쉬워.', 'easier', ['easyer', 'more easy', 'easiest']],
    ['I am ___ than before.', '나는 전보다 행복해.', 'happier', ['happyer', 'more happy', 'happiest']],
    ['This street is ___ than that one.', '이 거리는 저 거리보다 붐벼.', 'busier', ['busyer', 'more busy', 'busiest']],
    ['This bag is ___ than that one.', '이 가방은 저것보다 무거워.', 'heavier', ['heavyer', 'more heavy', 'heaviest']],
  ] },
  { id: 'more', meaning: '더 ~한 (긴 말)', tip: 'beautiful, interesting처럼 긴 말은 앞에 more + than. -er을 붙이지 않아.', close: others(MORE, 'more'), items: [
    ['This book is ___ than that one.', '이 책은 저 책보다 재미있어.', 'more interesting', ['interestinger', 'most interesting', 'interesting']],
    ['Health is ___ than money.', '건강이 돈보다 중요해.', 'more important', ['importanter', 'most important', 'important']],
    ['This puzzle is ___ than the last one.', '이 퍼즐은 지난번 것보다 어려워.', 'more difficult', ['difficulter', 'most difficult', 'difficult']],
    ['Roses are ___ than daisies.', '장미는 데이지보다 아름다워.', 'more beautiful', ['beautifuler', 'most beautiful', 'beautiful']],
    ['Soccer is ___ than baseball here.', '여기선 축구가 야구보다 인기가 많아.', 'more popular', ['popularer', 'most popular', 'popular']],
    ['Planes are ___ than cars.', '비행기는 자동차보다 비싸.', 'more expensive', ['expensiver', 'most expensive', 'expensive']],
  ] },
  { id: 'irregular', meaning: '더 좋은·더 나쁜 (모양이 완전히 바뀜)', tip: 'good·well → better → best, bad → worse → worst. gooder, badder라고 하지 않아!', close: others(MORE, 'irregular'), items: [
    ['Your idea is ___ than mine.', '네 생각이 내 생각보다 좋아.', 'better', ['gooder', 'more good', 'best']],
    ['I feel ___ than yesterday.', '어제보다 몸이 나아졌어.', 'better', ['gooder', 'more well', 'best']],
    ['The weather is ___ than last week.', '날씨가 지난주보다 나빠.', 'worse', ['badder', 'more bad', 'worst']],
    ['She sings ___ than me.', '그녀는 나보다 노래를 잘해.', 'better', ['gooder', 'more well', 'best']],
    ['My cold got ___ last night.', '어젯밤에 감기가 더 심해졌어.', 'worse', ['badder', 'more bad', 'worst']],
    ['This movie is ___ than the book.', '이 영화는 책보다 별로야.', 'worse', ['badder', 'more bad', 'worst']],
  ] },
  { id: 'est', meaning: '가장 ~한 (짧은 말)', tip: '셋 이상 중에서 가장일 땐 the + 짧은 말-est. tall → the tallest', close: others(MOST, 'est'), items: [
    ['He is the ___ boy in my class.', '그는 우리 반에서 가장 키가 큰 아이야.', 'tallest', ['taller', 'most tall', 'tallist']],
    ['Today is the ___ day of the year.', '오늘은 일 년 중 가장 더운 날이야.', 'hottest', ['hotest', 'hotter', 'most hot']],
    ['Everest is the ___ mountain in the world.', '에베레스트는 세계에서 가장 높은 산이야.', 'highest', ['higher', 'most high', 'highst']],
    ['She is the ___ runner on our team.', '그녀는 우리 팀에서 가장 빠른 선수야.', 'fastest', ['faster', 'most fast', 'fastist']],
    ['This is the ___ box here.', '이게 여기서 가장 작은 상자야.', 'smallest', ['smaller', 'most small', 'smallist']],
    ['Who is the ___ in your family?', '너희 가족 중 누가 가장 나이가 많아?', 'oldest', ['older', 'most old', 'olderest']],
  ] },
  { id: 'most', meaning: '가장 ~한 (긴 말)', tip: '긴 말은 the most + 말. beautiful → the most beautiful', close: others(MOST, 'most'), items: [
    ['This is the ___ song in Korea.', '이건 한국에서 가장 인기 있는 노래야.', 'most popular', ['popularest', 'more popular', 'much popular']],
    ['It was the ___ day of my life.', '내 인생에서 가장 아름다운 날이었어.', 'most beautiful', ['beautifulest', 'more beautiful', 'much beautiful']],
    ['Math is the ___ subject for me.', '나한테 수학이 가장 어려운 과목이야.', 'most difficult', ['difficultest', 'more difficult', 'much difficult']],
    ['This is the ___ book in the library.', '이게 도서관에서 가장 재미있는 책이야.', 'most interesting', ['interestingest', 'more interesting', 'much interesting']],
    ['Family is the ___ thing to me.', '나에게는 가족이 가장 중요해.', 'most important', ['importantest', 'more important', 'much important']],
    ['This is the ___ watch in the store.', '이게 가게에서 가장 비싼 시계야.', 'most expensive', ['expensivest', 'more expensive', 'much expensive']],
  ] },
  { id: 'oneofthe', meaning: '가장 ~한 것 중 하나', tip: 'one of the + 최상급 + 여러 개(-s) = 가장 ~한 것 중 하나. one of the best singers', close: others(MOST, 'oneofthe'), items: [
    ['She is one of the ___ singers in Korea.', '그녀는 한국에서 가장 노래 잘하는 가수 중 한 명이야.', 'best', ['better', 'goodest', 'most good']],
    ['It is one of the ___ cities in the world.', '그곳은 세계에서 가장 큰 도시 중 하나야.', 'biggest', ['bigger', 'bigest', 'most big']],
    ['This is one of the ___ games ever.', '이건 지금까지 가장 신나는 게임 중 하나야.', 'most exciting', ['excitingest', 'more exciting', 'much exciting']],
    ['He is one of the ___ players on the team.', '그는 팀에서 가장 빠른 선수 중 한 명이야.', 'fastest', ['faster', 'fastist', 'most fast']],
    ['Seoul is one of the ___ cities in Asia.', '서울은 아시아에서 가장 붐비는 도시 중 하나야.', 'busiest', ['busier', 'busyest', 'most busy']],
    ['It was one of the ___ days of my life.', '내 인생에서 가장 행복한 날 중 하루였어.', 'happiest', ['happier', 'happyest', 'most happy']],
  ] },
  { id: 'asas', meaning: '~만큼 ~한 (같은 정도)', tip: 'as + 원래 모양 + as = ~만큼 ~해. as 사이에는 -er, -est를 붙이지 않아.', items: [
    ['I am ___ my brother.', '나는 우리 형만큼 키가 커.', 'as tall as', ['as taller as', 'taller as', 'as tallest as']],
    ['This bag is ___ a rock.', '이 가방은 바위만큼 무거워.', 'as heavy as', ['as heavier as', 'heavier as', 'as heaviest as']],
    ['She runs ___ a cheetah.', '그녀는 치타만큼 빨리 달려.', 'as fast as', ['as faster as', 'faster as', 'as fastest as']],
    ['My cat is ___ a small dog.', '우리 고양이는 작은 개만큼 커.', 'as big as', ['as bigger as', 'bigger as', 'as biggest as']],
    ['This test was ___ the last one.', '이번 시험은 지난번만큼 쉬웠어.', 'as easy as', ['as easier as', 'easier as', 'as easiest as']],
    ['Your room is ___ mine.', '네 방은 내 방만큼 깨끗해.', 'as clean as', ['as cleaner as', 'cleaner as', 'as cleanest as']],
  ] },
  { id: 'notas', meaning: '~만큼 ~하지 않은', tip: 'not as + 원래 모양 + as = ~만큼 ~하지 않아. 둘이 같지 않을 때 써.', items: [
    ['My bag is ___ yours.', '내 가방은 네 것만큼 무겁지 않아.', 'not as heavy as', ['not as heavier as', 'not heavier as', 'not as heaviest as']],
    ['This movie is ___ the book.', '이 영화는 책만큼 재미있지 않아.', 'not as interesting as', ['not as more interesting as', 'not more interesting as', 'not as most interesting as']],
    ['I am ___ my sister.', '나는 언니만큼 키가 크지 않아.', 'not as tall as', ['not as taller as', 'not taller as', 'not as tallest as']],
    ['Today is ___ yesterday.', '오늘은 어제만큼 춥지 않아.', 'not as cold as', ['not as colder as', 'not colder as', 'not as coldest as']],
    ['A bike is ___ a car.', '자전거는 자동차만큼 빠르지 않아.', 'not as fast as', ['not as faster as', 'not faster as', 'not as fastest as']],
    ['His room is ___ mine.', '그의 방은 내 방만큼 크지 않아.', 'not as big as', ['not as bigger as', 'not bigger as', 'not as biggest as']],
  ] },
  { id: 'much', meaning: '훨씬 더 (비교를 세게)', tip: '비교급 앞에 much를 쓰면 훨씬 더. very는 비교급 앞에 쓰지 않아! (much bigger ⭕ very bigger ❌)', items: [
    ['This box is ___ bigger than that one.', '이 상자는 저것보다 훨씬 커.', 'much', ['very', 'more', 'most']],
    ['Today is ___ colder than yesterday.', '오늘은 어제보다 훨씬 추워.', 'much', ['very', 'more', 'so']],
    ['My brother is ___ taller than me.', '형은 나보다 훨씬 키가 커.', 'much', ['very', 'most', 'so']],
    ['This game is ___ more fun than that one.', '이 게임이 저것보다 훨씬 재미있어.', 'much', ['very', 'most', 'so']],
    ['A plane is ___ faster than a car.', '비행기는 자동차보다 훨씬 빨라.', 'much', ['very', 'more', 'most']],
    ['I feel ___ better now.', '이제 훨씬 나아졌어.', 'much', ['very', 'more', 'most']],
  ] },
  { id: 'than', meaning: '~보다 (비교하는 대상)', tip: '비교급 다음에 than + 비교하는 것. then(그때)과 헷갈리지 마!', items: [
    ['My dog is bigger ___ your dog.', '우리 개는 너희 개보다 커.', 'than', ['then', 'as', 'that']],
    ['I am older ___ my sister.', '나는 여동생보다 나이가 많아.', 'than', ['then', 'as', 'that']],
    ['Summer is hotter ___ spring.', '여름은 봄보다 더워.', 'than', ['then', 'as', 'that']],
    ['This is more expensive ___ that.', '이게 저것보다 비싸.', 'than', ['then', 'as', 'to']],
    ['He runs faster ___ me.', '그는 나보다 빨리 달려.', 'than', ['then', 'as', 'to']],
    ['Cats sleep more ___ dogs.', '고양이는 개보다 잠을 더 많이 자.', 'than', ['then', 'as', 'to']],
  ] },
];

// 문장 만들기에 섞는 한 단어 조각 후보(틀린 보기 조각이 모자랄 때)
export const COMPARE_DECOYS = ['more', 'most', 'than', 'as', 'very', 'much', 'so', 'then'];
