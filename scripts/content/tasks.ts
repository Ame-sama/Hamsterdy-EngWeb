// Writing prompts and speaking topics built around the VOA Learning English
// lessons and articles used for listening and reading (public domain sources).
const VOA = "https://learningenglish.voanews.com";
const src = (title: string, url: string) => `\n\n*Gợi ý đọc/nghe trước: [${title}](${url}) — VOA Learning English.*`;

export const WRITING = [
  {
    title: "Email kể về thời tiết nơi bạn sống", level: "A1", kind: "EMAIL", minWords: 40, maxWords: 80,
    prompt: `Your pen friend wants to know about the weather where you live.\n\nWrite an **email**. Say:\n- what the weather is like today\n- what the weather is usually like in summer and winter\n- your favourite season` + src("Let's Learn English Lesson 9: Is It Cold?", `${VOA}/a/lets-learn-english-lesson-9-is-it-cold/3261789.html`),
    rubric: "Covers all three points; simple present tense; weather words (sunny, windy, cold, warm).",
  },
  {
    title: "Mô tả một lễ hội ở Việt Nam", level: "A2", kind: "DESCRIPTION", minWords: 60, maxWords: 120,
    prompt: `In the United States, people celebrate Independence Day with fireworks, parades and food.\n\nDescribe a **festival or holiday** in Vietnam. Write about when it is, what people do, and what you like about it.` + src("Independence Day in the US", `${VOA}/a/independence-day-in-the-us/7680621.html`),
    rubric: "Explains when, what people do and a personal opinion; uses time expressions and present simple.",
  },
  {
    title: "Email mời bạn đi xem phim", level: "A2", kind: "EMAIL", minWords: 60, maxWords: 120,
    prompt: `Write an **email** to invite a friend to the cinema this weekend. Include:\n- which film and why you want to see it\n- when and where to meet\n- one polite request (for example: *Would you mind…?*)` + src("Let's Learn English Level 2 Lesson 19: Movie Night", `${VOA}/a/lets-learn-english-level-2-lesson-19/4242927.html`),
    rubric: "Invitation with time/place; at least one indirect question or polite request.",
  },
  {
    title: "Một mục tiêu bạn đang theo đuổi", level: "B1", kind: "DESCRIPTION", minWords: 100, maxWords: 180,
    prompt: `Anna wanted to run a marathon after one hour of training. Ashley told her that training a little every day is a good habit.\n\nDescribe a **goal** you are working towards. Explain why it matters to you, what you do every day to reach it, and what problems you have had.` + src("Let's Learn English Lesson 51: A Good Habit", `${VOA}/a/lets-learn-english-lesson-51/3773577.html`),
    rubric: "Clear goal, reasons, daily habits, problems; present perfect continuous (I've been training…).",
  },
  {
    title: "Thư cảm ơn nhà phát minh", level: "B1", kind: "EMAIL", minWords: 100, maxWords: 160,
    prompt: `Imagine you could send an **email** to Wilbur and Orville Wright.\n\nThank them for their invention, tell them how people travel by air today, and ask them one question.` + src("Wilbur and Orville Wright: The First Airplane", `${VOA}/a/wilbur-and-orville-wright-the-first-airplane/7998765.html`),
    rubric: "Polite email; past simple for their work, present simple for today; one question.",
  },
  {
    title: "Một công trình nổi tiếng nên đến thăm", level: "B1", kind: "DESCRIPTION", minWords: 120, maxWords: 200,
    prompt: `The Golden Gate Bridge and the Statue of Liberty are famous American landmarks.\n\nDescribe a **famous building, bridge or monument** in your country. Write about its history, what it looks like and why visitors should see it.` + src("The Golden Gate Bridge", `${VOA}/a/the-golden-gate-bridge-san-francisco-s-historic-suspension-bridge/7995847.html`),
    rubric: "History (past simple, passive: was built in…), description, recommendation.",
  },
  {
    title: "Nên học kỹ năng thủ công ở trường?", level: "B2", kind: "ESSAY", minWords: 200, maxWords: 300,
    prompt: `Fewer young people today learn skills like sewing, knitting or repairing things.\n\nWrite an **essay**: Should schools teach practical skills such as sewing or cooking? Give reasons and examples.` + src("Sew and Knit", `${VOA}/a/sew-and-knit-/7995839.html`),
    rubric: "Clear position, two developed reasons with examples, counter-argument, conclusion.",
  },
  {
    title: "Du lịch thành phố lịch sử", level: "B2", kind: "ESSAY", minWords: 200, maxWords: 300,
    prompt: `Philadelphia attracts millions of visitors with its history and its food.\n\nWrite an **essay**: Is it better for a city to protect its old buildings or to replace them with modern ones? Discuss both views and give your opinion.` + src("Philadelphia: a City Famous for its History", `${VOA}/a/philadelphia-a-city-famous-for-its-history-/7983180.html`),
    rubric: "Discusses both views, gives an opinion, uses linking words and hedging.",
  },
  {
    title: "Người có ảnh hưởng đến đất nước bạn", level: "B2", kind: "ESSAY", minWords: 200, maxWords: 320,
    prompt: `James Madison is called the "Father of the Constitution" although he is less famous than other founders.\n\nWrite an **essay** about a person who had an important but little-known influence on your country or community. Explain what they did and why people should remember them.` + src("James Madison, Father of America's Constitution", `${VOA}/a/james-madison-father-of-america-s-constitution/7986616.html`),
    rubric: "Introduces the person, explains contributions with detail, argues for recognition.",
  },
  {
    title: "Học từ những ngày nhàm chán", level: "C1", kind: "ESSAY", minWords: 250, maxWords: 350,
    prompt: `Some tasks feel "like watching grass grow", yet many people say boredom helps creativity.\n\nWrite an **essay**: Is boredom useful in modern life, where phones keep us busy all the time? Support your view with reasons and examples.` + src("'Watching the Grass Grow' Is Not Fun", `${VOA}/a/watching-the-grass-grow-is-not-fun/8003108.html`),
    rubric: "Nuanced argument, idiomatic language, hedging, well-organised paragraphs.",
  },
];

export const SPEAKING = [
  { title: "Thời tiết hôm nay", level: "A1", prompt: "Talk about the weather today where you are. Is it hot, cold, sunny or rainy? What do you like to do in this weather?" },
  { title: "Một ngày lễ bạn thích", level: "A1", prompt: "Talk about your favourite holiday. When is it? Who do you spend it with? What do you eat and do?" },
  { title: "Bộ phim gần đây", level: "A2", prompt: "Describe a film you watched recently. What was it about? Who did you watch it with? Would you recommend it?" },
  { title: "Thú cưng và gia đình", level: "A2", prompt: "Do you have a pet, or would you like one? Talk about the animal and why some people say pets are part of the family." },
  { title: "Một thói quen tốt", level: "B1", prompt: "Describe a good habit you have or want to build, such as exercising or reading. How did you start, and how has it changed your life?" },
  { title: "Nếu bạn có siêu năng lực", level: "B1", prompt: "If you could have one superpower, what would it be and why? How would you use it to help other people?" },
  { title: "Nơi bạn muốn giới thiệu cho du khách", level: "B1", prompt: "Recommend a place in your country for tourists. What can they see and eat there, and what is the best time to visit?" },
  { title: "Phát minh thay đổi thế giới", level: "B2", prompt: "Which invention has changed people's lives the most: the airplane, the phone or the internet? Explain your choice with examples." },
  { title: "Giữ gìn công trình cổ", level: "B2", prompt: "Should governments spend money to protect old buildings and monuments? Give reasons for and against, then your opinion." },
  { title: "Lời khuyên cho người học tiếng Anh", level: "C1", prompt: "What advice would you give someone who wants to improve their English listening skills? Talk about methods that work, mistakes to avoid, and how to stay motivated." },
];
