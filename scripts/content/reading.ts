// Reading practice from VOA Learning English articles written by VOA
// (public domain). Texts: seed-data/reading/<slug>.json
// (scripts/fetch-voa-reading.ts). Questions are written for this app.
import { q, type Question } from "./types";

export const READING: { slug: string; level: string; viTitle: string; questions: Question[]; dropFrom?: RegExp; drop?: RegExp }[] = [
  {
    slug: "independence-day",
    level: "A2",
    viTitle: "Ngày Độc lập ở Mỹ",
    questions: [
      q("On which day did the Continental Congress vote for independence?", ["July 4, 1776", "July 2, 1776", "July 3, 1777", "July 4, 1777"], 1, "\"July 2 is the day the Continental Congress … voted for independence from Britain.\""),
      q("Who mainly wrote the Declaration of Independence?", ["John Adams", "Pauline Maier", "Thomas Jefferson", "George Washington"], 2, "\"…the Declaration of Independence, mainly written by Thomas Jefferson…\""),
      q("Why was the first celebration held on July 4, 1777?", ["Congress remembered too late to celebrate on July 2", "It was the day the Declaration was signed", "The weather was bad on July 2", "John Adams chose that day"], 0, "\"They remembered on July 3. It was too late to celebrate on July 2.\""),
      q("When did July 4th become an official holiday?", ["1776", "1812", "1826", "1870"], 3, "\"In 1870, the U.S. Congress made July 4th an official holiday.\""),
      q("Why does the fireworks show in Anchorage, Alaska start at midnight?", ["It is too cold earlier", "There are 19 hours of daylight", "It is a local law", "People work late"], 1, "\"With 19 hours of daylight this time of year…\""),
    ],
  },
  {
    slug: "christmas-history",
    level: "B1",
    viTitle: "Lịch sử Giáng sinh ở Mỹ",
    drop: /^(From VOA Learning English, I'm|Today, Steve Ember|Here are Steve Ember)/,
    questions: [
      q("In the first half of the 19th century, Christmas in America was…", ["already a national holiday", "celebrated in different ways and not yet an official holiday", "banned in every state", "celebrated only in New York"], 1, "\"…there was no set way of celebrating the day, which was not yet an official holiday.\""),
      q("Which group banned the celebration of Christmas?", ["Calvinist Christians", "Episcopalians", "Moravians", "Dutch immigrants"], 0, "\"Calvinist Christians banned the celebration of Christmas.\""),
      q("Who brought the tradition of putting lights, sweets and toys on evergreen trees?", ["British landowners", "Dutch immigrants", "French settlers", "German immigrants"], 3, "\"German immigrants brought their tradition…\""),
      q("Which state was the first to make Christmas a state holiday?", ["New York", "Massachusetts", "Louisiana", "Pennsylvania"], 2, "\"Louisiana was the first state to make the move in 1837.\""),
      q("Santa Claus is based on the story of…", ["Saint Nicholas", "Washington Irving", "President Grant", "a Dutch king"], 0, "\"This character is based on the story of Saint Nicholas…\""),
    ],
  },
  {
    slug: "beach-coast-shore",
    level: "B1",
    viTitle: "Beach, coast hay shore?",
    drop: /^(For our readers and listeners|And that's Ask a Teacher)/,
    questions: [
      q("Which of the three words is the most specific?", ["Coast", "Shore", "Beach", "They are the same"], 2, "\"The word 'beach' is the most specific of the three words.\""),
      q("Which phrase do we use for specific activities, e.g. playing football?", ["at the beach", "on the beach", "off the beach", "by the beach"], 1, "\"We usually say 'on the beach' when describing specific activities…\""),
      q("Why can Baltimore be called an East Coast city?", ["It has many beaches", "It is on an island", "\"Coast\" can describe a wide area", "It is right on the ocean"], 2, "\"We can use the word to describe a wide area…\""),
      q("\"The island is about 60 kilometers ___ the coast of Africa.\"", ["on", "at", "in", "off"], 3, "\"off the coast of\" mô tả vùng biển so với một nơi trên đất liền."),
      q("Which sentence about \"shore\" is true?", ["It can mean a beach, but not always", "It only means a sandy beach", "It is only used for lakes", "It means a city near the sea"], 0, "\"Shore can sometimes mean the beach, but not always.\""),
    ],
  },
  {
    slug: "watching-grass-grow",
    level: "B1",
    viTitle: "Thành ngữ: như ngồi xem cỏ mọc",
    drop: /^(And now Words and Their Stories|And that's all the time)/,
    questions: [
      q("We use \"like watching grass grow\" to describe something…", ["exciting", "boring", "beautiful", "dangerous"], 1, "\"…to describe an experience that is uninteresting.\""),
      q("Which word in the story has a similar meaning?", ["Tedious", "Colorful", "Noticeable", "Active"], 0, "\"Another good word to describe it is tedious.\""),
      q("How long was the politician's speech in the example?", ["Ten minutes", "One hour", "Two hours", "All day"], 2, "\"…he gave a two-hour long acceptance speech.\""),
      q("A person who \"doesn't let the grass grow under their feet\" is…", ["lazy", "always active", "a gardener", "afraid of change"], 1, "Dùng cho người luôn bận rộn, luôn di chuyển."),
      q("Which season does the story begin by describing?", ["Summer", "Autumn", "Winter", "Spring"], 3, "\"Springtime is a time of renewal and growth.\""),
    ],
  },
  {
    slug: "sew-and-knit",
    level: "B1",
    viTitle: "Sew và knit khác nhau thế nào?",
    drop: /^(For our readers and listeners|And that's Ask a Teacher)/,
    questions: [
      q("What is an important difference between sewing and knitting?", ["Sewing connects cloth that is already made; knitting makes the cloth from yarn", "Sewing is only done by machines", "Knitting uses a needle and thread", "There is no difference"], 0, "\"When we sew, we connect pieces of fabric… When we knit, we make the cloth itself.\""),
      q("What does a person usually need to knit?", ["A sewing machine", "A needle and thread", "Yarn and two knitting needles", "Pieces of fabric"], 2, "\"…a person uses thicker strings called yarn, along with two thin sticks called knitting needles.\""),
      q("How thick is knitting yarn generally?", ["Less than one millimeter", "Two to five millimeters", "About one centimeter", "Ten millimeters"], 1, "\"…knitting yarn is generally two to five millimeters thick.\""),
      q("What were women who sewed clothes in factories called?", ["Tailors", "Sewists", "Knitters", "Seamstresses"], 3, "\"They were called 'seamstresses.'\""),
      q("A person whose job is to sew or repair clothes so they fit well is a…", ["tailor", "knitter", "designer", "seamstress"], 0, "\"…is called a tailor.\""),
    ],
  },
  {
    slug: "wright-brothers",
    level: "B1",
    viTitle: "Anh em nhà Wright và chiếc máy bay đầu tiên",
    questions: [
      q("Where did the Wright brothers test their ideas about flight?", ["Dayton, Ohio", "Kill Devil Hill, near Kitty Hawk", "Melville, Indiana", "Washington, D.C."], 1, "\"It was called Kill Devil Hill, near the town of Kitty Hawk.\""),
      q("When did they make the world's first engine-powered flight?", ["December 17, 1903", "Autumn 1908", "1867", "1912"], 0, "\"On December 17th, 1903, they made the world's first flight…\""),
      q("How long was Orville in the air on that first flight?", ["36 seconds", "One minute", "Five minutes", "12 seconds"], 3, "\"He was in the air for 12 seconds.\""),
      q("What happened in 1908?", ["Wilbur died", "Orville was born", "Wilbur gave demonstration flights in France", "They built their first glider"], 2, "\"In 1908, Wilbur went to France. He gave demonstration flights…\""),
      q("Where is the Wright brothers' first airplane today?", ["In a museum in France", "At Kitty Hawk", "In Dayton, Ohio", "In the Air and Space Museum in Washington, D.C."], 3, "\"…is in the Air and Space Museum in Washington, D.C.\""),
    ],
  },
  {
    slug: "golden-gate-bridge",
    level: "B1",
    viTitle: "Cầu Cổng Vàng",
    dropFrom: /^Strauss wrote a poem/,
    questions: [
      q("What is the Golden Gate Bridge named after?", ["Its golden color", "The body of water below it", "A gold mine", "Its engineer"], 1, "\"It is named after the body of water below it.\""),
      q("When was the bridge opened for use?", ["1933", "1964", "1937", "1903"], 2, "\"The bridge was opened for use in 1937.\""),
      q("Why was the color \"international orange\" chosen?", ["It is cheap", "It is easier to see through the fog", "It matches the sunset", "It protects the steel"], 1, "\"…it is easier to see through the heavy fog…\""),
      q("Which bridge has the longest span today?", ["The Akashi-Kaikyo Bridge in Japan", "The Golden Gate Bridge", "The Verrazano Narrows Bridge", "A bridge in China"], 0, "\"Today, the Akashi-Kaikyo Bridge in Japan has the longest span.\""),
      q("How much does it cost to walk across the bridge?", ["One dollar", "Five dollars", "It depends on the day", "Nothing"], 3, "\"…there is no cost to do so.\""),
    ],
  },
  {
    slug: "philadelphia",
    level: "B2",
    viTitle: "Philadelphia – thành phố của lịch sử",
    questions: [
      q("Who founded Pennsylvania and designed Philadelphia?", ["Benjamin Franklin", "George Washington", "William Penn", "Thomas Jefferson"], 2, "\"William Penn … founded Pennsylvania … He also designed the city.\""),
      q("Penn interpreted the name \"Philadelphia\" to mean…", ["city of brotherly love", "city on the river", "city of freedom", "new England"], 0, "\"…a term he interpreted to mean 'city of brotherly love' in Greek.\""),
      q("When was Philadelphia the nation's capital?", ["1680–1690", "1785–1790", "1776–1783", "2003"], 1, "\"It served as the nation's capital from 1785 to 1790.\""),
      q("Where did colonial leaders declare independence?", ["The National Constitution Center", "Reading Terminal Market", "The National Liberty Museum", "Independence Hall"], 3, "\"That was where colonial leaders declared independence…\""),
      q("What is a Philly cheesesteak?", ["A sandwich of thin meat and cheese on a long roll", "A kind of soup", "A cheese cake", "A grilled steak with rice"], 0, "\"They are made of thin pieces of meat covered with cheese… served on a long roll.\""),
    ],
  },
  {
    slug: "james-madison",
    level: "B2",
    viTitle: "James Madison – cha đẻ Hiến pháp Mỹ",
    questions: [
      q("When was Madison elected president?", ["1776", "1787", "1808", "1812"], 2, "\"Madison was elected president of the United States in 1808.\""),
      q("Madison imagined a government with three parts. Which list is correct?", ["An executive, a legislature and an independent Supreme Court", "A king, a parliament and courts", "States, cities and towns", "A president, an army and a bank"], 0, "\"…one with an executive, a legislature, and an independent Supreme Court.\""),
      q("What did Madison do during the Constitutional Convention?", ["He led the army", "He took very detailed notes", "He refused to speak", "He wrote the state constitution of Virginia"], 1, "\"Historians say Madison took very detailed notes…\""),
      q("In the article, \"ratify\" means…", ["to change", "to reject", "to write", "to vote to approve"], 3, "\"…had to ratify, or vote to approve, the document.\""),
      q("Why do people call Madison \"Father of the Constitution\"?", ["He was the first president", "His ideas became the basis of the Constitution and he supported a strong national government", "He signed the Declaration of Independence", "He was the oldest founder"], 1, "\"His ideas became the basis for the U.S. Constitution.\""),
    ],
  },
  {
    slug: "statue-of-liberty",
    level: "B2",
    viTitle: "Tượng Nữ thần Tự do",
    drop: /^(The Statue of Liberty from the air|A pedestal to hold the 200 tons of weight was finished later\.)$/,
    questions: [
      q("Who designed the Statue of Liberty?", ["Gustave Eiffel", "Frederic Auguste Bartholdi", "Grover Cleveland", "A team of American artists"], 1, "\"A French sculptor, Frederic Auguste Bartholdi, designed it…\""),
      q("The statue was a gift from…", ["the people of France", "the King of France", "the city of Paris", "the British government"], 0, "\"…was a gift from the people of France.\""),
      q("What did Gustave Eiffel create for the statue?", ["Its torch", "Its crown", "The pedestal", "The structure to support its weight"], 3, "\"French engineer Alexandre Gustave Eiffel created the necessary technology.\""),
      q("How did the statue travel to New York?", ["In one piece on a large ship", "By airplane", "In 350 pieces packed in more than 200 boxes", "It was built in New York"], 2, "\"…separated the statue into 350 pieces… in more than 200 wooden boxes.\""),
      q("What do the seven points of the crown represent?", ["The seven founders", "The light of freedom on the seven seas and seven continents", "The seven days of the week", "Seven American states"], 1, "\"Each point is meant to represent the light of freedom…\""),
    ],
  },
];
