// Listening practice from VOA Learning English "Let's Learn English"
// (public domain). Transcripts/audio: seed-data/listening/<slug>.json
// (scripts/fetch-voa-listening.ts). Questions are written for this app.
import { q, type Question } from "./types";

export const LISTENING: { slug: string; viTitle: string; questions: Question[] }[] = [
  {
    slug: "lle1-09",
    viTitle: "Trời có lạnh không?",
    questions: [
      q("Where does Anna live?", ["New York", "Washington, D.C.", "Mexico City", "Chicago"], 1, "\"Here in Washington, DC, the weather changes often.\""),
      q("What does Anna check every day?", ["The news", "Her email", "The weather forecast", "The bus times"], 2, "\"So, every day I check the forecast.\""),
      q("The phone says it is 18 degrees Celsius. What is that in Fahrenheit?", ["18 degrees", "45 degrees", "81 degrees", "65 degrees"], 3, "\"That is 65 degrees Fahrenheit. That's warm.\""),
      q("What is the weather really like when Anna goes outside?", ["Cold, windy and snowy", "Warm and sunny", "Hot and rainy", "Cool and cloudy"], 0, "\"It is cold and windy and snowy!\""),
      q("Why was the phone's forecast wrong for Anna?", ["The phone was broken", "It gave the weather for Mexico City", "It gave yesterday's weather", "It only used Fahrenheit"], 1, "\"It is warm and sunny … in Mexico City, Mexico.\""),
    ],
  },
  {
    slug: "lle1-13",
    viTitle: "Chúc mừng sinh nhật William Shakespeare!",
    questions: [
      q("How does Anna feel at the beginning?", ["Happy", "Tired", "Bored", "Angry"], 2, "\"But today I feel bored.\""),
      q("What is the party for?", ["William Shakespeare's birthday", "Anna's birthday", "A visit from the Queen", "A new museum"], 0, "\"It's a big birthday party for the writer William Shakespeare.\""),
      q("Which of these does Anna NOT do at the party?", ["Listen to a drum band", "Watch a puppet show", "Sword fight", "Sing a song"], 3, "Anna nghe trống, xem múa rối và đấu kiếm; cô không hát."),
      q("Who does Anna say is very unusual to see in Washington?", ["A politician", "The President", "The Queen of England", "A famous writer"], 2, "\"Seeing the Queen of England is very unusual!\""),
      q("What does Anna usually like to do on a Sunday afternoon?", ["Watch puppet shows", "Exercise, shop and garden", "Listen to drum bands", "Visit friends"], 1, "\"I like to exercise. I like to shop. I like to garden.\""),
    ],
  },
  {
    slug: "lle1-34",
    viTitle: "Mình sẽ làm gì?",
    questions: [
      q("Which holiday is the lesson about?", ["Thanksgiving", "Christmas", "Halloween", "Independence Day"], 2, "\"Halloween is very popular in the United States.\""),
      q("Why does Anna need Genie's help?", ["She doesn't have a costume", "She is lost", "She can't find the party", "She has no candy"], 0, "\"I don't have a costume. Can you help me?\""),
      q("What does Rebecca study?", ["Music", "Journalism", "Law", "Medicine"], 1, "\"I study journalism.\""),
      q("What will Kaveh do today?", ["Start a new job", "Graduate from college", "Move to a new city", "Ask his girlfriend to marry him"], 3, "\"Today, I will ask my girlfriend to marry me.\""),
      q("What costume does Anna wear at the end?", ["A genie", "A rock star", "A superhero", "A mind reader"], 1, "\"I'm a rock star!\""),
    ],
  },
  {
    slug: "lle1-51",
    viTitle: "Một thói quen tốt",
    questions: [
      q("What is a marathon?", ["A long race", "A charity dinner", "A kind of medal", "A city park"], 0, "\"A marathon is a long race.\""),
      q("How long has Anna been training?", ["One week", "Two days", "An hour and seven minutes", "One month"], 2, "\"I've been training for an hour … no, an hour and seven minutes!\""),
      q("What advice does Ashley give Anna?", ["Buy new shoes", "Train a little every day", "Run only at night", "Find a coach"], 1, "\"Training a little every day is a good habit to get into.\""),
      q("Why can't Anna enter the race?", ["It is full", "She is late", "It costs too much", "It is a race for children"], 3, "\"This race is for children.\""),
      q("What is Anna's new goal at the end?", ["To help raise money for sick children", "To win a medal", "To run faster than Ashley", "To train every morning"], 0, "\"…our goal, which is to raise money for sick children.\""),
    ],
  },
  {
    slug: "lle2-19",
    viTitle: "Đêm xem phim",
    questions: [
      q("What does Anna ask the movie theater worker on the phone?", ["The ticket price", "How to get to the theater", "What time the movie starts", "What food they sell"], 1, "\"Can you tell me how to get to your movie theater?\""),
      q("According to Professor Bot, indirect questions are…", ["shorter than direct questions", "only used with friends", "more polite and a little more formal", "less polite"], 2, "\"Indirect questions are more polite and a little more formal.\""),
      q("During the previews, what does Pete ask Anna not to do?", ["Talk", "Eat popcorn", "Use her phone", "Stand up"], 0, "\"So, would you mind not talking?\""),
      q("Why does the security guard take Pete out?", ["He was eating loudly", "He was using his phone", "He didn't have a ticket", "He yelled in the theater"], 3, "\"Excuse me, sir. You can't yell in a movie theater.\""),
      q("Which of these is an indirect question?", ["Turn off your phone!", "Where is it?", "Would you mind turning down your phone light?", "What are you doing?!"], 2, "Câu bắt đầu bằng \"Would you mind…\" là câu hỏi gián tiếp."),
    ],
  },
  {
    slug: "lle2-20",
    viTitle: "Lái thử xe",
    questions: [
      q("What news story are Anna, Penelope and Rick making?", ["A robot factory", "The Washington Car Show", "A music festival", "A cooking show"], 1, "\"Welcome to the Washington Car Show!\""),
      q("Ms. Weaver told them to show lots of cars, interview people and…", ["have fun", "drive a Jaguar", "finish early", "dance with a robot"], 0, "\"She also said that we should have fun.\""),
      q("\"She said that we need to show lots of cars\" is an example of…", ["direct speech", "a question", "the future tense", "reported speech"], 3, "Kể lại lời người khác không dùng nguyên văn: reported speech."),
      q("What did Hank the Robot say about Anna?", ["She is the best dancer", "He has never seen anyone try so hard", "She should go home", "She can drive well"], 1, "\"I've never seen anyone try so hard.\""),
      q("What does Penelope want at the end?", ["To test drive again", "To interview more people", "To get lunch", "To see the robot"], 2, "\"But I want to get lunch, Anna!\""),
    ],
  },
  {
    slug: "lle2-24",
    viTitle: "Mình thấy siêu quá!",
    questions: [
      q("Where is Anna going tonight?", ["To a superhero convention", "To the movies", "To a concert", "To a birthday party"], 0, "\"Tonight I'm going to the big superhero convention.\""),
      q("What happens to Anna?", ["She falls down", "She loses her phone", "She is hit by lightning", "She meets Wonder Woman"], 2, "\"Anna was just hit by lightning.\""),
      q("Professor Bot says we use \"had better\" to…", ["give advice", "talk about the past", "say what we prefer", "ask polite questions"], 0, "\"We use had better to give advice.\""),
      q("What new name does Anna give herself?", ["Super Anna", "Lightning Bolt Lady", "Thunder Girl", "Wonder Woman"], 1, "\"I would rather be called Lightning Bolt Lady!\""),
      q("Which superpower does Anna NOT try?", ["Mind reading", "Becoming invisible", "Flying", "Super strength"], 3, "Anna thử đọc suy nghĩ, tàng hình, tạo trường lực và bay."),
    ],
  },
  {
    slug: "lle2-25",
    viTitle: "Chỉ là con người",
    questions: [
      q("What does Lightning Bolt Lady do to learn about her superpowers?", ["She reads books about lightning", "She asks a scientist", "She watches TV", "She calls her friends"], 0, "\"So, she read many books about lightning.\""),
      q("Which superpower does she discover first?", ["Flying", "Invisibility", "Super-speed walking", "Mind reading"], 2, "\"Super-speed walking is definitely one of my superpowers.\""),
      q("How does she help the woman on the phone?", ["She finds her keys", "She charges her phone", "She calls a taxi", "She carries her bags"], 1, "\"Excuse me, I can charge your phone.\""),
      q("Why can't the children light the fire?", ["It is too windy", "They have no matches", "Their parent says no", "The wood is too wet"], 3, "\"That wood will never burn. It is too wet.\""),
      q("\"She had been walking into that wall for about 15 minutes\" uses the…", ["past simple", "present perfect", "past perfect continuous", "future continuous"], 2, "had been + V-ing: quá khứ hoàn thành tiếp diễn."),
    ],
  },
  {
    slug: "lle2-26",
    viTitle: "Người giống hệt mình",
    questions: [
      q("What does Anna's article say?", ["Somewhere in the world, someone looks just like you", "People with curly hair are nicer", "Twins are very rare", "Hats are popular again"], 0, "\"Somewhere in the world there is someone who looks just like you.\""),
      q("What is the new woman's job?", ["Teacher", "Reporter", "Career consultant", "Doctor"], 2, "\"I think she's a career consultant.\""),
      q("How does Penelope describe the new woman?", ["Shy", "Mean", "Nervous", "Funny"], 1, "\"She's not nervous or shy. She's mean.\""),
      q("Why does Evilana want the room?", ["To eat lunch", "To play a game", "To meet Pete", "To give a lecture"], 3, "\"I need this room for a lecture.\""),
      q("What happened to Pete's eye?", ["Evilana hit him", "He fell down", "A ball hit him", "He hurt it playing a game"], 0, "\"Evilana 'accidentally' hit me.\""),
    ],
  },
  {
    slug: "lle2-28",
    viTitle: "Đi đếm chim",
    questions: [
      q("What event did Anna and Kelly join?", ["An ice cream festival", "The Great City Bird Count", "A poetry contest", "A spy training class"], 1, "\"I am so glad we joined the Great City Bird Count!\""),
      q("Which birds has Anna seen?", ["Only pigeons", "Many kinds of birds", "Owls and eagles", "No birds at all"], 0, "\"I've only seen pigeons … lots and lots of pigeons!\""),
      q("What did Anna count instead of birds?", ["Spies", "Birds' nests", "Ice cream trucks", "Poems"], 2, "\"I found 10 ice cream trucks in this five-block area.\""),
      q("What is in the man's briefcase?", ["Top-secret information", "Money", "Ice cream", "His poems"], 3, "\"All my poems are in there.\""),
      q("\"We're supposed to be counting birds\" — \"be supposed to\" means…", ["you are expected to do something", "you must do it by law", "you might do it", "you did it in the past"], 0, "\"To be supposed to means you are expected to do something.\""),
    ],
  },
];
