// Grammar lessons: short Vietnamese summaries written for this app, each
// pointing to the matching VOA Learning English "Everyday Grammar" article
// (public domain) for further reading. Quiz questions are written for this app.
import { q, type Question } from "./types";

const VOA = "https://learningenglish.voanews.com";

export const GRAMMAR: { title: string; level: string; source: { title: string; url: string }; content: string; questions: Question[] }[] = [
  {
    title: "Quá khứ đơn và hiện tại hoàn thành",
    level: "A2",
    source: { title: "Simple Past and Present Perfect", url: `${VOA}/a/everyday-grammar-simple-past-and-present-perfect/2752310.html` },
    content: `**Quá khứ đơn (V2/-ed):** hành động đã kết thúc tại một thời điểm xác định trong quá khứ.
- *I **visited** Da Lat **last year**.*
- Dấu hiệu: yesterday, last week, in 2020, ago.

**Hiện tại hoàn thành (have/has + V3):** nối quá khứ với hiện tại — không nói rõ lúc nào, hoặc còn kéo dài đến nay.
- *I **have visited** Da Lat **twice**.* (trải nghiệm)
- *She **has lived** here **since** 2019.* (còn tiếp diễn)
- Dấu hiệu: ever, never, already, yet, just, since, for, so far.

> Không dùng hiện tại hoàn thành với mốc thời gian đã qua: *I have seen him yesterday* là **sai** → *I saw him yesterday.*`,
    questions: [
      q("I ___ my keys. I can't find them anywhere.", ["lost", "have lost", "was losing", "lose"], 1, "Kết quả còn ở hiện tại (chưa tìm thấy): hiện tại hoàn thành."),
      q("We ___ to Hue last summer.", ["have gone", "go", "went", "have been going"], 2, "Mốc thời gian xác định 'last summer': quá khứ đơn."),
      q("___ you ever ___ sushi?", ["Did / eat", "Have / eaten", "Do / eat", "Were / eating"], 1, "'ever' hỏi về trải nghiệm: hiện tại hoàn thành."),
      q("She has worked here ___ 2018.", ["for", "ago", "in", "since"], 3, "'since' + mốc thời gian."),
      q("They moved to Hanoi three years ___.", ["ago", "since", "for", "already"], 0, "'ago' đi với quá khứ đơn."),
      q("Which sentence is correct?", ["I have seen that film yesterday.", "I saw that film yesterday.", "I have saw that film yesterday.", "I see that film yesterday."], 1, "'yesterday' là mốc quá khứ xác định: dùng quá khứ đơn."),
    ],
  },
  {
    title: "Cách nói về tương lai",
    level: "A2",
    source: { title: "Fun with Future Tenses", url: `${VOA}/a/everyday-grammar-fun-with-future-tenses/2935173.html` },
    content: `**will + V:** quyết định ngay lúc nói, lời hứa, dự đoán chung.
- *It's cold. I **will close** the window.*

**be going to + V:** kế hoạch đã định trước, dự đoán có căn cứ.
- *I'**m going to visit** my grandparents this weekend.*
- *Look at those clouds! It'**s going to rain**.*

**Hiện tại tiếp diễn:** lịch hẹn đã sắp xếp.
- *We **are meeting** the teacher at 3 p.m.*

**Hiện tại đơn:** lịch trình cố định (tàu, xe, giờ học).
- *The train **leaves** at 7:15.*`,
    questions: [
      q("The phone is ringing. — OK, I ___ it.", ["am going to answer", "will answer", "answer", "am answering"], 1, "Quyết định ngay lúc nói: will."),
      q("Look at the sky! It ___ rain.", ["is going to", "will to", "rains", "is raining to"], 0, "Dự đoán có căn cứ (thấy mây): be going to."),
      q("The bus ___ at 6:30 tomorrow morning.", ["will leaving", "is going leave", "leaves", "leave"], 2, "Lịch trình cố định: hiện tại đơn."),
      q("I ___ my dentist on Friday. I made the appointment last week.", ["see", "will see", "am seeing", "saw"], 2, "Lịch hẹn đã sắp xếp: hiện tại tiếp diễn."),
      q("Don't worry, I promise I ___ tell anyone.", ["won't", "am not going", "don't", "am not"], 0, "Lời hứa: will/won't."),
      q("What ___ you going to do after graduation?", ["will", "do", "are", "have"], 2, "be going to: 'are you going to…'."),
    ],
  },
  {
    title: "So sánh hơn và so sánh nhất",
    level: "A2",
    source: { title: "Everyday Grammar: Comparatives and Superlatives", url: `${VOA}/a/everyday-grammar-comparatives-superlatives/2989386.html` },
    content: `**Tính từ ngắn (1 âm tiết, hoặc 2 âm tiết tận cùng -y):**
- So sánh hơn: *-er + than* → *tall**er** than*, *happ**ier** than*
- So sánh nhất: *the -est* → *the tall**est***, *the happ**iest***

**Tính từ dài:** *more … than* / *the most …* → *more expensive than*, *the most interesting*

**Bất quy tắc:** good → better → the best; bad → worse → the worst; far → farther/further → the farthest/furthest.

**So sánh bằng:** *as + adj + as* → *She is **as tall as** her brother.*`,
    questions: [
      q("Hanoi is ___ than Hue.", ["big", "biggest", "bigger", "more big"], 2, "Tính từ ngắn 'big': bigger (gấp đôi phụ âm)."),
      q("This is the ___ book I have ever read.", ["more interesting", "most interesting", "interestingest", "interesting"], 1, "Tính từ dài, so sánh nhất: the most interesting."),
      q("My English is getting ___ every day.", ["good", "gooder", "best", "better"], 3, "good → better."),
      q("Today is ___ day of the year.", ["the hottest", "the most hot", "hotter", "the hotter"], 0, "So sánh nhất của 'hot': the hottest."),
      q("She is as ___ as her mother.", ["taller", "tall", "tallest", "more tall"], 1, "as + tính từ nguyên mẫu + as."),
      q("Which is correct?", ["more happy than", "happyer than", "happier than", "most happier"], 2, "Tận cùng -y: đổi y → i + er."),
    ],
  },
  {
    title: "Từ chỉ số lượng (some, any, much, many…)",
    level: "A2",
    source: { title: "How Much Do You Know about Quantifiers?", url: `${VOA}/a/how-much-do-you-know-about-quantifiers/3206680.html` },
    content: `- Chỉ với danh từ **đếm được** (số nhiều): many, a few, few
- Chỉ với danh từ **không đếm được**: much, a little, little
- Dùng được cho cả hai: a lot of / lots of, some, any

- **some:** câu khẳng định, lời mời/đề nghị → *Would you like **some** tea?*
- **any:** câu phủ định và câu hỏi → *There isn't **any** milk.*
- **a few / a little:** một ít (đủ dùng); **few / little:** rất ít (gần như không có).
- **How many** + danh từ đếm được; **How much** + danh từ không đếm được.`,
    questions: [
      q("How ___ water do you drink every day?", ["many", "much", "few", "a few"], 1, "'water' không đếm được: how much."),
      q("There aren't ___ eggs in the fridge.", ["some", "much", "any", "a little"], 2, "Câu phủ định: any."),
      q("I have ___ friends in this city, so I'm not lonely.", ["a few", "a little", "much", "little"], 0, "Danh từ đếm được, nghĩa tích cực: a few."),
      q("Would you like ___ coffee?", ["any", "many", "few", "some"], 3, "Lời mời: some."),
      q("He has very ___ money, so he can't buy it.", ["few", "little", "many", "a few"], 1, "'money' không đếm được, nghĩa 'rất ít': little."),
      q("How ___ students are there in your class?", ["much", "lot", "many", "any"], 2, "'students' đếm được: how many."),
    ],
  },
  {
    title: "Who's hay whose?",
    level: "A2",
    source: { title: "Who's and Whose", url: `${VOA}/a/who-s-and-whose/7693007.html` },
    content: `Hai từ phát âm giống nhau /huːz/ nhưng khác nghĩa:

**who's = who is / who has**
- ***Who's** at the door?* (= Who is)
- ***Who's** finished the test?* (= Who has)

**whose = của ai** (hỏi về sở hữu, hoặc làm đại từ quan hệ)
- ***Whose** bag is this?*
- *That's the girl **whose** brother is a doctor.*

> Mẹo: thay bằng "who is/who has". Nếu câu vẫn đúng → *who's*; nếu sai → *whose*.`,
    questions: [
      q("___ phone is ringing?", ["Who's", "Whose", "Who", "Who is"], 1, "Hỏi sở hữu: whose."),
      q("___ coming to the party tonight?", ["Whose", "Whom", "Who's", "Who has"], 2, "= Who is coming: who's."),
      q("I met a man ___ car was stolen.", ["whose", "who's", "who", "which"], 0, "Đại từ quan hệ chỉ sở hữu: whose."),
      q("___ seen my glasses?", ["Whose", "Who's", "Who is", "Whom"], 1, "= Who has seen: who's."),
      q("\"Who's\" can be short for…", ["who was", "who does", "who is or who has", "whose"], 2, "who's = who is / who has."),
      q("This is the student ___ essay won the prize.", ["who's", "who", "that", "whose"], 3, "Sở hữu (bài luận của học sinh): whose."),
    ],
  },
  {
    title: "Động từ khuyết thiếu (can, must, should…)",
    level: "B1",
    source: { title: "You Really Should Learn Modals!", url: `${VOA}/a/you-really-should-learn-modals-everyday-gramamr/3355517.html` },
    content: `Động từ khuyết thiếu + **V nguyên mẫu** (không "to", không chia theo ngôi).

- **Khả năng:** can, could, be able to
- **Xin phép / đề nghị lịch sự:** can, could, may
- **Lời khuyên:** should, ought to, had better
- **Bắt buộc:** must (người nói thấy cần), have to (quy định bên ngoài)
- **Không cần thiết:** don't have to
- **Cấm:** mustn't
- **Khả năng xảy ra:** may, might, could

- *You **mustn't** smoke here.* (cấm) ≠ *You **don't have to** come.* (không cần)`,
    questions: [
      q("You ___ wear a seat belt. It's the law.", ["might", "have to", "could", "don't have to"], 1, "Quy định bên ngoài: have to."),
      q("It's Sunday. You ___ get up early.", ["mustn't", "don't have to", "can't", "shouldn't to"], 1, "Không cần thiết: don't have to."),
      q("You look tired. You ___ go to bed early.", ["should", "must to", "can't", "might not"], 0, "Lời khuyên: should."),
      q("Students ___ use their phones during the exam.", ["don't have to", "needn't", "mustn't", "may"], 2, "Cấm: mustn't."),
      q("Take an umbrella. It ___ rain later.", ["must", "might", "has to", "should to"], 1, "Khả năng có thể xảy ra: might."),
      q("Which sentence is correct?", ["She can to swim.", "She cans swim.", "She can swims.", "She can swim."], 3, "Modal + V nguyên mẫu, không chia."),
    ],
  },
  {
    title: "Câu điều kiện loại 0, 1, 2",
    level: "B1",
    source: { title: "If You Learn Conditionals, You'll Be Glad You Did!", url: `${VOA}/a/if-you-learn-conditionals-you-ll-be-glad-you-did-/3173342.html` },
    content: `**Loại 0 – sự thật hiển nhiên:** If + hiện tại đơn, hiện tại đơn
- *If you heat ice, it **melts**.*

**Loại 1 – có thể xảy ra ở hiện tại/tương lai:** If + hiện tại đơn, **will** + V
- *If it **rains** tomorrow, we **will stay** at home.*

**Loại 2 – không có thật ở hiện tại:** If + quá khứ đơn, **would** + V
- *If I **had** more time, I **would learn** Japanese.*
- Với "to be" dùng **were** cho mọi ngôi: *If I **were** you, I would accept the job.*

> Mệnh đề *if* có thể đứng sau: *We will stay at home if it rains.* (không cần dấu phẩy).`,
    questions: [
      q("If it ___ tomorrow, we will cancel the picnic.", ["will rain", "rains", "rained", "would rain"], 1, "Loại 1: If + hiện tại đơn."),
      q("If I ___ rich, I would travel around the world.", ["am", "will be", "were", "be"], 2, "Loại 2 (không có thật): were."),
      q("If you mix red and white, you ___ pink.", ["get", "would get", "got", "will got"], 0, "Loại 0 (sự thật): hiện tại đơn."),
      q("If she studies hard, she ___ the exam.", ["would pass", "passed", "will pass", "passes to"], 2, "Loại 1: will + V."),
      q("What ___ you do if you found a wallet on the street?", ["will", "would", "do", "did"], 1, "Loại 2: would + V."),
      q("If I were you, I ___ that job.", ["will take", "take", "took", "would take"], 3, "Lời khuyên với loại 2: would + V."),
    ],
  },
  {
    title: "Cụm động từ (phrasal verbs)",
    level: "B1",
    source: { title: "Everyday Grammar: Introducing Phrasal Verbs", url: `${VOA}/a/everyday-grammar-introducing-phrasal-verbs/3010251.html` },
    content: `**Cụm động từ = động từ + tiểu từ** (up, down, off, on, out…). Nghĩa thường khác hẳn động từ gốc.

- **give up:** từ bỏ
- **look after:** chăm sóc
- **turn on / turn off:** bật / tắt
- **find out:** tìm ra, phát hiện
- **put off:** hoãn lại
- **get up:** thức dậy

**Tách được / không tách được:**
- *Turn **off** the light.* = *Turn **the light** off.* = *Turn **it** off.* (đại từ phải đứng giữa; *turn off it* là sai)
- *She **looks after** her grandmother.* (không tách được)`,
    questions: [
      q("Please turn ___ the TV. I'm trying to sleep.", ["up", "on", "off", "in"], 2, "turn off: tắt."),
      q("Don't give ___! You can do it.", ["up", "off", "out", "in"], 0, "give up: bỏ cuộc."),
      q("Who looks ___ your children when you are at work?", ["for", "after", "up", "out"], 1, "look after: chăm sóc."),
      q("The meeting was put ___ until next week.", ["up", "on", "out", "off"], 3, "put off: hoãn lại."),
      q("Which sentence is correct?", ["Turn off it.", "Turn it off.", "Turn of it.", "It turn off."], 1, "Đại từ đứng giữa động từ và tiểu từ."),
      q("I need to find ___ what time the train leaves.", ["out", "off", "up", "on"], 0, "find out: tìm ra."),
    ],
  },
  {
    title: "Mệnh đề quan hệ (who, which, that, where, when)",
    level: "B1",
    source: { title: "A Reason to Understand Adjective Clauses", url: `${VOA}/a/a-reason-to-understand-adjective-clauses/5734619.html` },
    content: `Mệnh đề quan hệ (adjective clause) bổ nghĩa cho danh từ đứng trước.

- **who:** người
- **which:** vật
- **that:** người hoặc vật (mệnh đề xác định)
- **whose:** sở hữu
- **where:** nơi chốn
- **when:** thời gian

- *The woman **who** lives next door is a nurse.*
- *This is the café **where** we first met.*
- *I remember the day **when** I started school.*

**Mệnh đề không xác định** (có dấu phẩy) không dùng *that*: *Da Nang, **which** is in central Vietnam, has beautiful beaches.*`,
    questions: [
      q("The man ___ helped me was very kind.", ["which", "who", "where", "whose"], 1, "Thay cho người: who."),
      q("This is the house ___ I was born.", ["which", "when", "where", "who"], 2, "Nơi chốn: where."),
      q("The book ___ you gave me is great.", ["who", "where", "whose", "that"], 3, "Vật, mệnh đề xác định: that/which."),
      q("Hanoi, ___ is the capital of Vietnam, has a long history.", ["which", "that", "where", "who"], 0, "Mệnh đề không xác định (có dấu phẩy): which, không dùng that."),
      q("Do you remember the day ___ we met?", ["where", "when", "which", "who"], 1, "Thời gian: when."),
      q("She is the singer ___ songs I love.", ["who", "that", "whose", "which"], 2, "Sở hữu: whose."),
    ],
  },
  {
    title: "Nói giảm nói tránh (hedging)",
    level: "B2",
    source: { title: "It's 'Kind of Just' Hedging", url: `${VOA}/a/it-s-kind-of-just-hedging/7689850.html` },
    content: `**Hedging** là cách làm câu nói bớt chắc chắn hoặc bớt mạnh, để lịch sự hơn hoặc thận trọng hơn — rất phổ biến trong giao tiếp và văn viết học thuật.

**Các cách thường gặp:**
- Trạng từ làm nhẹ: *kind of, sort of, a bit, just, quite, rather*
  → *It's **kind of** expensive.*
- Động từ khuyết thiếu: *may, might, could*
  → *This **might** be the reason.*
- Động từ "ý kiến": *seem, appear, tend to, suggest*
  → *The results **seem to** show…*
- Cụm mở đầu: *I think, In my opinion, It is possible that…*

> So sánh: *Your plan is wrong.* (thẳng) → *I **think** your plan **might** need **a few** changes.* (lịch sự)`,
    questions: [
      q("Which sentence is the most polite?", ["Your essay is bad.", "Your essay might need a little more work.", "Rewrite your essay.", "Your essay is wrong."], 1, "Dùng might + a little để làm nhẹ."),
      q("\"It's ___ cold in here. Could you close the window?\"", ["a bit", "very very", "totally", "extremely"], 0, "'a bit' làm nhẹ lời phàn nàn."),
      q("In academic writing, which verb helps a writer avoid sounding too certain?", ["prove", "show clearly", "suggest", "guarantee"], 2, "'suggest' là động từ hedging."),
      q("\"The data ___ that young people read less than before.\"", ["proves for sure", "appears to show", "absolutely shows", "must show"], 1, "'appear to' giảm mức chắc chắn."),
      q("Which word is NOT usually used for hedging?", ["kind of", "might", "tend to", "definitely"], 3, "'definitely' làm câu chắc chắn hơn."),
      q("Why do speakers use hedging?", ["To sound more polite or careful", "To sound angry", "To give orders", "To make sentences shorter"], 0, "Mục đích: lịch sự, thận trọng."),
    ],
  },
];
