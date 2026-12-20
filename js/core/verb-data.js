// 동사 지도의 내용: 10구역 × 동사 10개, 구역마다 비슷한 동사 한 묶음
// 한 줄 = 동사 | 뜻 | 과거형 | 과거분사 | 지난 일 문장 | 해석 | 쓰임:문장 | 해석
// 쓰임: s = 지금·늘 하는 일(-s), b = 원래 모양, p = have 뒤 과거분사. {…} 안이 정답이자 빈칸
const ZONES_RAW = [
  ['-ed만 붙이면 끝!', '지난 일은 끝에 -ed. 이미 e로 끝나면 -d만 붙여.', `
play|놀다|played|played|We {played} soccer after school yesterday.|우리는 어제 방과 후에 축구를 했다.|s:She {plays} the piano every day.|그녀는 매일 피아노를 친다.
want|원하다|wanted|wanted|I {wanted} a new bike last year.|나는 작년에 새 자전거를 원했다.|s:He {wants} some water now.|그는 지금 물을 원한다.
help|돕다|helped|helped|I {helped} my mom last night.|나는 어젯밤에 엄마를 도왔다.|b:Can you {help} me?|나를 도와줄 수 있니?
clean|청소하다|cleaned|cleaned|We {cleaned} the classroom yesterday.|우리는 어제 교실을 청소했다.|b:You should {clean} your room.|너는 방을 청소해야 한다.
watch|지켜보다|watched|watched|We {watched} a movie last night.|우리는 어젯밤에 영화를 봤다.|s:He {watches} TV after dinner every day.|그는 매일 저녁을 먹고 TV를 본다.
like|좋아하다|liked|liked|I {liked} this song when I was young.|나는 어렸을 때 이 노래를 좋아했다.|s:My sister {likes} strawberries.|내 여동생은 딸기를 좋아한다.
live|살다|lived|lived|They {lived} in Busan two years ago.|그들은 2년 전에 부산에 살았다.|s:My uncle {lives} in Canada now.|우리 삼촌은 지금 캐나다에 산다.
use|사용하다|used|used|I {used} your pen yesterday.|나는 어제 네 펜을 썼다.|b:May I {use} your phone?|네 전화기를 써도 될까?
move|움직이다|moved|moved|We {moved} to a new house last month.|우리는 지난달에 새집으로 이사했다.|b:Don't {move}! Stay there.|움직이지 마! 거기 있어.
close|닫다|closed|closed|She {closed} the window a minute ago.|그녀는 방금 창문을 닫았다.|b:Please {close} the door.|문을 닫아 주세요.`],
  ['철자가 살짝 바뀌는 동사', 'y는 i로 바꾸고 -ed, 짧게 끝나는 말은 마지막 글자를 한 번 더!', `
study|공부하다|studied|studied|I {studied} English last night.|나는 어젯밤에 영어를 공부했다.|s:He {studies} math every day.|그는 매일 수학을 공부한다.
cry|울다|cried|cried|The baby {cried} a lot last night.|아기가 어젯밤에 많이 울었다.|b:Don't {cry}. It's okay.|울지 마. 괜찮아.
try|해 보다|tried|tried|I {tried} kimchi pizza last week.|나는 지난주에 김치 피자를 먹어 봤다.|b:I want to {try} it again.|나는 그것을 다시 해 보고 싶다.
carry|나르다|carried|carried|He {carried} the heavy box an hour ago.|그는 한 시간 전에 무거운 상자를 날랐다.|s:She {carries} a small bag every day.|그녀는 매일 작은 가방을 들고 다닌다.
worry|걱정하다|worried|worried|Mom {worried} about me last night.|엄마는 어젯밤에 나를 걱정했다.|b:Don't {worry} about the test.|시험은 걱정하지 마.
stop|멈추다|stopped|stopped|The bus {stopped} suddenly a minute ago.|버스가 방금 갑자기 멈췄다.|s:This bus {stops} at my school every morning.|이 버스는 매일 아침 우리 학교에 선다.
plan|계획하다|planned|planned|We {planned} a party last week.|우리는 지난주에 파티를 계획했다.|b:Let's {plan} our trip.|우리 여행을 계획하자.
drop|떨어뜨리다|dropped|dropped|I {dropped} my phone yesterday.|나는 어제 전화기를 떨어뜨렸다.|b:Be careful not to {drop} the cup.|컵을 떨어뜨리지 않게 조심해.
clap|손뼉을 치다|clapped|clapped|Everyone {clapped} after the show last night.|어젯밤 공연이 끝나고 모두 손뼉을 쳤다.|b:Let's {clap} together.|다 같이 손뼉을 치자.
hug|껴안다|hugged|hugged|She {hugged} her dog last night.|그녀는 어젯밤에 강아지를 껴안았다.|b:I want to {hug} the baby.|나는 아기를 안아 주고 싶다.`],
  ['가장 많이 쓰는 동사', '매일 쓰는 동사라서 모양이 제멋대로야. 통째로 외우자!', `
be|~이다, 있다|was|been|I {was} sick yesterday.|나는 어제 아팠다.|p:I have {been} to Jeju twice.|나는 제주에 두 번 가 봤다.
do|하다|did|done|I {did} my homework last night.|나는 어젯밤에 숙제를 했다.|s:She {does} her homework every evening.|그녀는 매일 저녁 숙제를 한다.
have|가지고 있다|had|had|We {had} a test yesterday.|우리는 어제 시험이 있었다.|s:He {has} two brothers.|그는 남자 형제가 두 명 있다.
go|가다|went|gone|I {went} to the zoo last Sunday.|나는 지난 일요일에 동물원에 갔다.|s:She {goes} to school by bus every day.|그녀는 매일 버스를 타고 학교에 간다.
make|만들다|made|made|We {made} cookies yesterday.|우리는 어제 쿠키를 만들었다.|b:Let's {make} a snowman.|눈사람을 만들자.
say|말하다|said|said|He {said} hello to me yesterday.|그는 어제 나에게 인사를 했다.|s:She always {says} thank you.|그녀는 항상 고맙다고 말한다.
see|보다|saw|seen|I {saw} a rainbow yesterday.|나는 어제 무지개를 봤다.|p:Have you ever {seen} a whale?|고래를 본 적이 있니?
get|얻다, 받다|got|got|I {got} a present last Christmas.|나는 지난 크리스마스에 선물을 받았다.|s:He {gets} up at seven every day.|그는 매일 일곱 시에 일어난다.
come|오다|came|come|My grandma {came} to our house yesterday.|할머니가 어제 우리 집에 오셨다.|s:The bus {comes} every ten minutes.|버스는 십 분마다 온다.
eat|먹다|ate|eaten|I {ate} two bananas this morning.|나는 오늘 아침에 바나나 두 개를 먹었다.|p:I have already {eaten} lunch.|나는 이미 점심을 먹었다.`],
  ['모양이 거의 그대로인 동사', 'cut – cut – cut처럼 셋이 똑같은 동사가 많아. read는 과거형을 "레드"로 읽어!', `
cut|자르다|cut|cut|I {cut} the paper with scissors yesterday.|나는 어제 가위로 종이를 잘랐다.|s:My dad {cuts} the grass every week.|아빠는 매주 잔디를 깎는다.
put|놓다|put|put|I {put} the book on the desk last night.|나는 어젯밤에 책을 책상 위에 놓았다.|b:Please {put} your shoes here.|신발은 여기에 놓아 주세요.
hit|치다|hit|hit|He {hit} a home run yesterday.|그는 어제 홈런을 쳤다.|p:The ball has {hit} the window.|공이 창문을 쳤다.
hurt|다치게 하다|hurt|hurt|I {hurt} my knee last week.|나는 지난주에 무릎을 다쳤다.|b:I don't want to {hurt} you.|나는 너를 다치게 하고 싶지 않다.
shut|닫다, 감다|shut|shut|She {shut} the door loudly last night.|그녀는 어젯밤에 문을 세게 닫았다.|b:Please {shut} your eyes.|눈을 감아 주세요.
set|맞추다, 차리다|set|set|I {set} the alarm for six last night.|나는 어젯밤에 알람을 여섯 시로 맞췄다.|s:The sun {sets} in the west.|해는 서쪽으로 진다.
let|~하게 해 주다|let|let|Mom {let} me play games yesterday.|엄마는 어제 내가 게임을 하게 해 주셨다.|b:Please {let} me go.|나를 보내 주세요.
read|읽다|read|read|I {read} a fun book last night.|나는 어젯밤에 재미있는 책을 읽었다.|s:He {reads} a book every night.|그는 매일 밤 책을 읽는다.
become|~이 되다|became|become|She {became} a doctor last year.|그녀는 작년에 의사가 되었다.|b:I want to {become} a singer.|나는 가수가 되고 싶다.
run|달리다|ran|run|We {ran} to the bus stop yesterday.|우리는 어제 버스 정류장까지 달렸다.|s:He {runs} in the park every morning.|그는 매일 아침 공원에서 달린다.`],
  ['ought·aught 친구들', 'bought, caught처럼 비슷한 소리끼리 묶어서 외우면 쉬워.', `
buy|사다|bought|bought|Dad {bought} a cake yesterday.|아빠가 어제 케이크를 사셨다.|b:I want to {buy} this T-shirt.|나는 이 티셔츠를 사고 싶다.
bring|가져오다|brought|brought|She {brought} her dog to the park yesterday.|그녀는 어제 공원에 강아지를 데려왔다.|b:Please {bring} your umbrella.|우산을 가져와 주세요.
think|생각하다|thought|thought|I {thought} about you last night.|나는 어젯밤에 네 생각을 했다.|s:He {thinks} the game is fun.|그는 그 게임이 재미있다고 생각한다.
catch|잡다|caught|caught|The cat {caught} a mouse last night.|고양이가 어젯밤에 쥐를 잡았다.|b:Can you {catch} the ball?|공을 잡을 수 있니?
teach|가르치다|taught|taught|Mr. Kim {taught} us science last year.|김 선생님은 작년에 우리에게 과학을 가르치셨다.|s:She {teaches} English at my school now.|그녀는 지금 우리 학교에서 영어를 가르친다.
fight|싸우다|fought|fought|The two dogs {fought} yesterday.|개 두 마리가 어제 싸웠다.|b:Don't {fight} with your brother.|동생과 싸우지 마라.
tell|말해 주다|told|told|He {told} me a funny story last night.|그는 어젯밤에 나에게 웃긴 이야기를 해 줬다.|b:Can you {tell} me your name?|네 이름을 말해 줄래?
sell|팔다|sold|sold|They {sold} their old car last month.|그들은 지난달에 낡은 차를 팔았다.|s:The shop {sells} fresh bread every day.|그 가게는 매일 신선한 빵을 판다.
pay|돈을 내다|paid|paid|Mom {paid} for dinner last night.|엄마가 어젯밤에 저녁값을 내셨다.|b:You have to {pay} ten dollars.|너는 10달러를 내야 한다.
hear|듣다|heard|heard|I {heard} a strange sound last night.|나는 어젯밤에 이상한 소리를 들었다.|p:Have you {heard} the news?|그 소식 들었니?`],
  ['끝이 t로 바뀌는 동사', 'send – sent, keep – kept처럼 끝소리가 t가 돼.', `
send|보내다|sent|sent|I {sent} you a message yesterday.|나는 어제 너에게 메시지를 보냈다.|b:I will {send} you a card.|내가 너에게 카드를 보낼게.
spend|(돈·시간을) 쓰다|spent|spent|I {spent} all my money yesterday.|나는 어제 돈을 다 썼다.|s:He {spends} an hour reading every day.|그는 매일 한 시간을 책 읽는 데 쓴다.
lend|빌려주다|lent|lent|She {lent} me her pen yesterday.|그녀는 어제 나에게 펜을 빌려줬다.|b:Can you {lend} me some money?|나에게 돈 좀 빌려줄래?
build|짓다|built|built|They {built} this bridge ten years ago.|그들은 10년 전에 이 다리를 지었다.|b:Let's {build} a sandcastle.|모래성을 쌓자.
lose|잃어버리다|lost|lost|I {lost} my key yesterday.|나는 어제 열쇠를 잃어버렸다.|p:I have {lost} my umbrella.|나는 우산을 잃어버렸다.
keep|간직하다, 지키다|kept|kept|I {kept} the old toy until last year.|나는 작년까지 그 낡은 장난감을 간직했다.|b:Please {keep} this secret.|이 비밀을 지켜 줘.
sleep|자다|slept|slept|I {slept} for ten hours last night.|나는 어젯밤에 열 시간을 잤다.|s:The cat {sleeps} on my bed every night.|고양이는 매일 밤 내 침대에서 잔다.
feel|느끼다|felt|felt|I {felt} tired yesterday.|나는 어제 피곤했다.|s:The baby {feels} hungry now.|아기는 지금 배가 고프다.
leave|떠나다|left|left|The train {left} five minutes ago.|기차는 5분 전에 떠났다.|p:The bus has already {left}.|버스는 이미 떠났다.
meet|만나다|met|met|I {met} my friend last Saturday.|나는 지난 토요일에 친구를 만났다.|b:Nice to {meet} you.|만나서 반가워.`],
  ['뒤의 둘이 같은 동사', '과거형과 과거분사가 같아. 과거형 하나만 외우면 돼!', `
find|찾아내다|found|found|I {found} my cap under the bed yesterday.|나는 어제 침대 밑에서 모자를 찾았다.|p:Have you {found} your bag?|가방을 찾았니?
stand|서다|stood|stood|We {stood} in line for an hour yesterday.|우리는 어제 한 시간 동안 줄을 섰다.|b:Please {stand} up.|일어서 주세요.
understand|이해하다|understood|understood|I {understood} the question last time.|나는 지난번에 그 문제를 이해했다.|b:I can't {understand} this word.|나는 이 단어를 이해할 수 없다.
sit|앉다|sat|sat|We {sat} on the grass yesterday.|우리는 어제 잔디에 앉았다.|b:You can {sit} here.|여기 앉아도 돼.
win|이기다|won|won|Our team {won} the game last Friday.|우리 팀이 지난 금요일에 경기를 이겼다.|b:We want to {win} the next game.|우리는 다음 경기에서 이기고 싶다.
hold|잡고 있다|held|held|She {held} my hand yesterday.|그녀는 어제 내 손을 잡고 있었다.|b:Can you {hold} this bag?|이 가방을 들고 있어 줄래?
lead|이끌다|led|led|He {led} our team last year.|그는 작년에 우리 팀을 이끌었다.|s:This road {leads} to the beach.|이 길은 바닷가로 이어진다.
feed|먹이를 주다|fed|fed|I {fed} the ducks yesterday.|나는 어제 오리에게 먹이를 줬다.|s:She {feeds} her fish every morning.|그녀는 매일 아침 물고기에게 먹이를 준다.
shoot|쏘다|shot|shot|He {shot} the ball at the goal a minute ago.|그는 방금 골대로 공을 찼다.|b:Can you {shoot} an arrow?|화살을 쏠 수 있니?
mean|의미하다|meant|meant|I {meant} to call you last night.|나는 어젯밤에 너에게 전화하려고 했다.|s:This sign {means} "Stop."|이 표지판은 "멈춤"을 뜻한다.`],
  ['i-a-u, ow-ew-own', 'sing – sang – sung, know – knew – known. 노래처럼 외워 봐!', `
sing|노래하다|sang|sung|We {sang} together last night.|우리는 어젯밤에 함께 노래했다.|s:She {sings} very well.|그녀는 노래를 아주 잘한다.
swim|수영하다|swam|swum|I {swam} in the sea last summer.|나는 지난여름에 바다에서 수영했다.|b:I can {swim} fast.|나는 빨리 수영할 수 있다.
drink|마시다|drank|drunk|He {drank} three cups of milk yesterday.|그는 어제 우유를 세 컵 마셨다.|p:I have never {drunk} coffee.|나는 커피를 마셔 본 적이 없다.
begin|시작하다|began|begun|The movie {began} an hour ago.|영화는 한 시간 전에 시작했다.|s:School {begins} at nine every day.|학교는 매일 아홉 시에 시작한다.
ring|울리다|rang|rung|The bell {rang} a minute ago.|종이 방금 전에 울렸다.|p:The bell has just {rung}.|종이 막 울렸다.
know|알다|knew|known|I {knew} the answer yesterday.|나는 어제 답을 알고 있었다.|p:I have {known} her for five years.|나는 그녀를 5년 동안 알고 지냈다.
grow|자라다|grew|grown|I {grew} five centimeters last year.|나는 작년에 5센티미터 자랐다.|s:Rice {grows} well in this field.|이 밭에서는 벼가 잘 자란다.
throw|던지다|threw|thrown|He {threw} the ball to me a minute ago.|그는 방금 나에게 공을 던졌다.|b:Don't {throw} stones.|돌을 던지지 마라.
fly|날다|flew|flown|A bird {flew} over my head yesterday.|어제 새 한 마리가 내 머리 위로 날아갔다.|b:Penguins can't {fly}.|펭귄은 날 수 없다.
draw|그리다|drew|drawn|I {drew} a cat yesterday.|나는 어제 고양이를 그렸다.|p:She has {drawn} five pictures this week.|그녀는 이번 주에 그림을 다섯 장 그렸다.`],
  ['-en이 붙는 동사', 'written, given처럼 과거분사 끝에 -en이나 -n이 붙어.', `
write|쓰다|wrote|written|I {wrote} a letter last night.|나는 어젯밤에 편지를 썼다.|p:He has {written} three books.|그는 책을 세 권 썼다.
ride|타다|rode|ridden|We {rode} our bikes last Sunday.|우리는 지난 일요일에 자전거를 탔다.|p:Have you ever {ridden} a horse?|말을 타 본 적이 있니?
drive|운전하다|drove|driven|Dad {drove} us to the beach last summer.|아빠는 지난여름에 우리를 바닷가까지 태워 주셨다.|s:My aunt {drives} a bus.|우리 이모는 버스를 운전한다.
hide|숨다, 숨기다|hid|hidden|The cat {hid} under the sofa last night.|고양이가 어젯밤에 소파 밑에 숨었다.|p:He has {hidden} my shoes.|그가 내 신발을 숨겼다.
bite|물다|bit|bitten|A dog {bit} him last week.|지난주에 개가 그를 물었다.|p:A mosquito has {bitten} me.|모기가 나를 물었다.
give|주다|gave|given|She {gave} me a flower yesterday.|그녀는 어제 나에게 꽃을 줬다.|p:He has {given} me good advice.|그는 나에게 좋은 조언을 해 줬다.
take|가져가다|took|taken|He {took} my umbrella yesterday.|그는 어제 내 우산을 가져갔다.|p:Someone has {taken} my pen.|누군가 내 펜을 가져갔다.
fall|떨어지다, 넘어지다|fell|fallen|I {fell} off my bike last week.|나는 지난주에 자전거에서 떨어졌다.|s:Snow {falls} here every winter.|여기는 겨울마다 눈이 내린다.
forget|잊다|forgot|forgotten|I {forgot} my homework yesterday.|나는 어제 숙제를 깜빡했다.|p:I have {forgotten} his name.|나는 그의 이름을 잊어버렸다.
shake|흔들다|shook|shaken|She {shook} the bottle a minute ago.|그녀는 방금 병을 흔들었다.|b:You should {shake} the bottle first.|먼저 병을 흔들어야 한다.`],
  ['셋 다 다른 동사', 'speak – spoke – spoken. 세 모양이 모두 달라. 마지막 구역이야!', `
speak|(언어를) 말하다|spoke|spoken|He {spoke} to me in English yesterday.|그는 어제 나에게 영어로 말했다.|p:I have {spoken} to her before.|나는 전에 그녀와 이야기한 적이 있다.
break|깨뜨리다|broke|broken|I {broke} a cup yesterday.|나는 어제 컵을 깨뜨렸다.|p:Someone has {broken} the window.|누군가 창문을 깨뜨렸다.
choose|고르다|chose|chosen|She {chose} the blue dress yesterday.|그녀는 어제 파란 드레스를 골랐다.|p:Have you {chosen} a gift?|선물을 골랐니?
wake|(잠에서) 깨다|woke|woken|I {woke} up late yesterday.|나는 어제 늦게 일어났다.|s:He {wakes} up at six every day.|그는 매일 여섯 시에 깬다.
steal|훔치다|stole|stolen|A thief {stole} the money last night.|어젯밤에 도둑이 돈을 훔쳤다.|p:Someone has {stolen} my bike.|누군가 내 자전거를 훔쳐 갔다.
wear|입다|wore|worn|She {wore} a red dress last Friday.|그녀는 지난 금요일에 빨간 드레스를 입었다.|s:He {wears} glasses every day.|그는 매일 안경을 쓴다.
show|보여 주다|showed|shown|He {showed} me his photos yesterday.|그는 어제 나에게 사진을 보여 줬다.|p:She has {shown} me the way.|그녀는 나에게 길을 알려 줬다.
freeze|얼다|froze|frozen|The lake {froze} last night.|호수가 어젯밤에 얼었다.|p:The water has {frozen}.|물이 얼었다.
rise|오르다, 뜨다|rose|risen|The sun {rose} at six yesterday.|어제는 해가 여섯 시에 떴다.|s:The sun {rises} in the east.|해는 동쪽에서 뜬다.
blow|불다|blew|blown|The wind {blew} hard last night.|어젯밤에 바람이 세게 불었다.|p:Someone has {blown} out the candles.|누군가 촛불을 불어서 껐다.`],
];

// 비슷한 동사: [동사, 느낌]과 문제. {정답/다른 보기}
const PAIRS_RAW = [
  [[['look', 'at과 함께. 눈길을 돌려 쳐다보다'], ['see', '눈에 저절로 보이다'], ['watch', '움직이는 것을 한동안 지켜보다']], `
{Look/See/Watch} at the board, please.|칠판을 봐 주세요.
We {watch/see/look} TV after dinner.|우리는 저녁을 먹고 TV를 본다.
I can {see/look/watch} a bird over there.|저기 새 한 마리가 보인다.
Don't {look/see/watch} at me!|나를 쳐다보지 마!
I {watched/saw/looked} the fish for an hour.|나는 한 시간 동안 물고기를 지켜봤다.
I {saw/watched/looked} Tom by chance yesterday.|나는 어제 우연히 톰을 봤다.`],
  [[['listen', 'to와 함께. 귀 기울여 듣다'], ['hear', '소리가 저절로 들리다']], `
{Listen/Hear} to the teacher.|선생님 말씀을 잘 들어라.
I can't {hear/listen} you. Speak louder.|네 말이 안 들려. 더 크게 말해 줘.
I {listen/hear} to music every day.|나는 매일 음악을 듣는다.
Did you {hear/listen} that sound?|저 소리 들었어?
She is {listening/hearing} to the radio.|그녀는 라디오를 듣고 있다.
I {heard/listened} a loud noise last night.|나는 어젯밤에 큰 소리를 들었다.`],
  [[['make', '없던 것을 만들어 내다'], ['do', '일이나 할 일을 하다']], `
I {do/make} my homework after school.|나는 방과 후에 숙제를 한다.
Mom will {make/do} a cake for me.|엄마가 나에게 케이크를 만들어 주실 것이다.
Everyone {makes/does} mistakes.|누구나 실수를 한다.
Let's {do/make} the dishes together.|같이 설거지를 하자.
I want to {make/do} many friends.|나는 친구를 많이 사귀고 싶다.
I will {do/make} my best.|나는 최선을 다할 것이다.`],
  [[['go', '여기서 다른 곳으로 가다'], ['come', '말하는 사람 쪽으로 오다']], `
{Come/Go} here, please.|이리 와 주세요.
Let's {go/come} to the library over there.|저기 있는 도서관에 가자.
I {go/come} to bed at ten.|나는 열 시에 자러 간다.
Can you {come/go} to my house?|우리 집에 올 수 있니?
I want to {go/come} there.|나는 거기에 가고 싶다.
Santa {comes/goes} to our house every Christmas.|산타는 크리스마스마다 우리 집에 온다.`],
  [[['say', '말을 하다. 한 말이 바로 뒤에 온다'], ['tell', '누구에게 이야기해 주다. 듣는 사람이 바로 뒤에 온다'], ['speak', '언어를 말하다, 소리 내어 말하다']], `
Can you {speak/say/tell} English?|영어를 할 수 있니?
{Tell/Say/Speak} me about your family.|너희 가족에 대해 말해 줘.
She {said/told/spoke}, "I'm hungry."|그녀는 "나 배고파."라고 말했다.
He {told/said/spoke} us a funny story.|그는 우리에게 웃긴 이야기를 해 줬다.
Please {speak/say/tell} slowly.|천천히 말해 주세요.
Don't forget to {say/tell/speak} goodbye.|작별 인사 하는 걸 잊지 마.`],
  [[['study', '책을 보며 공부하다'], ['learn', '배워서 알게 되다, 할 수 있게 되다']], `
I {studied/learned} hard for the test.|나는 시험을 위해 열심히 공부했다.
I {learned/studied} how to swim last summer.|나는 지난여름에 수영하는 법을 배웠다.
We {learn/study} from our mistakes.|우리는 실수에서 배운다.
She {studies/learns} in the library for two hours every day.|그녀는 매일 도서관에서 두 시간씩 공부한다.
Babies {learn/study} to walk.|아기들은 걷는 법을 배운다.
I have to {study/learn} tonight. I have a test tomorrow.|나는 오늘 밤 공부해야 해. 내일 시험이 있어.`],
  [[['bring', '이쪽으로 가져오다, 데려오다'], ['take', '저쪽으로 가져가다, 데려가다']], `
{Bring/Take} your book here.|네 책을 여기로 가져와.
{Take/Bring} this box over there.|이 상자를 저쪽으로 가져가.
Can you {bring/take} me some water?|나에게 물 좀 가져다줄래?
{Take/Bring} this letter to the man over there.|이 편지를 저기 있는 남자에게 가져가.
He {brought/took} a gift to my party.|그는 내 파티에 선물을 가져왔다.
Dad {takes/brings} me to school every day.|아빠는 매일 나를 학교에 데려다주신다.`],
  [[['borrow', '내가 빌리다. from과 자주 쓴다'], ['lend', '남에게 빌려주다']], `
Can I {borrow/lend} your eraser?|네 지우개를 빌려도 될까?
Can you {lend/borrow} me your eraser?|네 지우개를 빌려줄래?
I {borrowed/lent} a book from the library.|나는 도서관에서 책을 빌렸다.
She {lent/borrowed} her umbrella to me.|그녀는 나에게 우산을 빌려줬다.
He {borrows/lends} pens from his friends.|그는 친구들에게서 펜을 빌린다.
I will {lend/borrow} you my bike.|내 자전거를 빌려줄게.`],
  [[['wear', '이미 입고 있다'], ['put on', '지금 막 입다']], `
{Put on/Wear} your coat now. Let's go out!|지금 코트를 입어. 나가자!
She is {wearing/putting on} a blue hat in this photo.|이 사진에서 그녀는 파란 모자를 쓰고 있다.
He {put on/wore} his shoes and ran out.|그는 신발을 신고 뛰어나갔다.
My grandpa always {wears/puts on} a watch.|우리 할아버지는 항상 시계를 차고 계신다.
Wait! I'm {putting on/wearing} my socks now.|기다려! 지금 양말을 신는 중이야.
We {wear/put on} a uniform at school all day.|우리는 학교에서 하루 종일 교복을 입고 있다.`],
  [[['look for', '아직 못 찾아서 찾아다니다'], ['find', '찾아내다, 발견하다']], `
I'm {looking for/finding} my key. Where is it?|나는 열쇠를 찾고 있어. 어디 있지?
I finally {found/looked for} my key!|드디어 열쇠를 찾았어!
We {looked for/found} the cat for two hours.|우리는 두 시간 동안 고양이를 찾아다녔다.
I {found/looked for} ten dollars on the street.|나는 길에서 10달러를 발견했다.
What are you {looking for/finding}?|너는 무엇을 찾고 있니?
She {found/looked for} her lost ring at last.|그녀는 마침내 잃어버린 반지를 찾았다.`],
];

const S_FORM = { be: 'is', have: 'has' };
const DOUBLE = 'stop plan drop clap hug cut put hit shut set let run get sit win swim begin forget'.split(' ');
const PP_ALSO = { show: ['showed'], get: ['gotten'] }; // 이것도 맞는 과거분사라 보기에 넣지 않는다

export function sForm(en) {
  if (S_FORM[en]) return S_FORM[en];
  if (/[^aeiou]y$/.test(en)) return `${en.slice(0, -1)}ies`;
  return en + (/(s|x|z|ch|sh|o)$/.test(en) ? 'es' : 's');
}
export function ingForm(en) {
  if (en === 'be') return 'being';
  if (DOUBLE.includes(en)) return `${en + en.at(-1)}ing`;
  return `${/[^e]e$/.test(en) ? en.slice(0, -1) : en}ing`;
}

// "I {went} home." → { before, answer, after, full }
export function parseBlank(text) {
  const [, before, inner, after] = text.match(/^(.*?)\{(.+?)\}(.*)$/);
  const options = inner.split('/');
  return { before, after, answer: options[0], options, full: before + options[0] + after };
}

const keep = text => text.replace(/-(?=[a-z])/g, '\u2011'); // -ed가 줄 끝에서 끊기지 않게
const rows = text => text.trim().split('\n').map(l => l.split('|'));
export const VERB_ZONES = ZONES_RAW.map(([title, tip, text], zone) => ({
  zone, title: keep(title), tip: keep(tip),
  verbs: rows(text).map(([en, ko, past, pp, s1, ko1, s2, ko2]) => ({
    key: en, en, ko, past, pp, s: sForm(en), ing: ingForm(en), ppAlso: PP_ALSO[en] || [], zone,
    sentences: [{ kind: 'past', ko: ko1, ...parseBlank(s1) }, { kind: s2[0], ko: ko2, ...parseBlank(s2.slice(2)) }],
  })),
  pair: {
    verbs: PAIRS_RAW[zone][0].map(([en, feel]) => ({ en, feel })),
    items: rows(PAIRS_RAW[zone][1]).map(([s, ko]) => ({ ko, ...parseBlank(s) })),
  },
}));
export const VERBS = VERB_ZONES.flatMap(z => z.verbs);
