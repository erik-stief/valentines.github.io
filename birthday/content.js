// ============================================================
//  EVERYTHING PERSONAL LIVES HERE. Edit freely.
//  Lines marked ✏️ ERIK are placeholders to replace.
// ============================================================
var P = "../DashBoard/Our%20Relationship%20So%20Far/pic/";

window.CONTENT = {
  name: "Samantha",
  age: 24,

  // Countdown target (Eastern time). Shown in person on Dec 5.
  unlockAt: "2026-12-05T00:00:00-05:00",

  secret: {
    // ✏️ ERIK: swap for a question only she'd know. List every spelling she might type.
    question: "Who's the goodest boy in our favourite photo together? 🐶",
    answers: ["milo"],
    wrong: [
      "Nice try, imposter 🕵️",
      "Hmm… are you SURE you're Samantha? 🤨",
      "Wrong! The birthday girl would know this 😤",
      "One more try, cutie 🥺"
    ]
  },

  // ✏️ ERIK: these reuse the Valentine's photos + lines. Swap in new ones (put files in birthday/photos/).
  memories: [
    { photo: P + "love.JPG", caption: "My one and only", date: "", back: "You are truly my one and only true love." },
    { photo: P + "dolled.JPEG", caption: "All dolled up", date: "", back: "You are, without a doubt, the most beautiful woman I know. (｡･ω･｡)ﾉ♡" },
    { photo: P + "york.JPG", caption: "New York", date: "", back: "One day I will marry you, I promise (ring)!" },
    { photo: P + "Book.png", caption: "Our story", date: "", back: "You've written your way into my heart, and I never want our story to end!" },
    { photo: P + "Christmas.png", caption: "Ugly Christmas PJs", date: "", back: "Look at us in our ugly christmas PJs!!! o(≧v≦)o" },
    { photo: P + "Hippies.png", caption: "Costume crew", date: "", back: "I am honoured to be able to dress up in goofy costumes year after year with you!" },
    { photo: P + "Leafs.png", caption: "Leafs fan", date: "", back: "I've never seen such a cute leafs fan!" },
    { photo: P + "Milo.png", caption: "Favourite photo", date: "", back: "This is my favourite photo of us, we will have to recreate it with our own dog someday." },
    { photo: P + "Hike.png", caption: "Puzzle pieces", date: "", back: "I love how well you fit into my life, you were the piece of the puzzle that completes me." },
    { photo: P + "family.png", caption: "Selfie duty", date: "", back: "Guess I will have to fight for my spot as designated selfie taker." }
  ],

  letter: {
    greeting: "Happy Birthday, my love,",
    // ✏️ ERIK: DRAFT — rewrite in your own words.
    paragraphs: [
      "Twenty-four looks really good on you. I wanted to make you something you could open again whenever you want — a little scrapbook of us, made just for you.",
      "✏️ ERIK: a favourite memory from this past year, and why it mattered to you.",
      "Thank you for matching my energy, for putting up with all my football talk, and for making ordinary days feel like the best ones. I love who I am when I'm with you.",
      "This year I'm going for Elite Boyfriend status. Consider this your official notice. 😌",
      "I can't wait to see everything 24 brings you, and I'm so lucky I get to be right there next to you for all of it."
    ],
    closing: "All my love, today and every day,",
    signature: "Turtle"
  },

  // Exactly one gift must have final: true. It stays locked until the others are scratched.
  gifts: [
    {
      title: "We're planning a trip ✈️",
      body: "Good for one laptops-open, snacks-included trip planning session together — and this time we actually book it.",
      link: null
    },
    {
      title: "Elite Boyfriend: Holiday Edition™",
      // ✏️ ERIK: your perks + the TikTok URL in `link`.
      body: "Holiday upgrade unlocked: hot chocolate on demand, unlimited Christmas movie picks, and I wrap all the gifts.",
      link: null,
      linkText: "The TikTok that started it 🎬"
    },
    {
      title: "Your electric blanket! 🔌🛏️",
      // ✏️ ERIK: say where it's hidden / wrapped.
      body: "No more cold toes this winter. Go look under the tree 🎄",
      photo: null,
      final: true
    }
  ],

  // Optional song; a 🔈 toggle appears (muted until tapped). Set to null to hide.
  music: "../DashBoard/Our%20Relationship%20So%20Far/music/Ordinary%20.mp3"
};
