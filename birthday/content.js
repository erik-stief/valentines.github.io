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
    // Capitals, spaces, accents and punctuation are ignored; add any other spellings she might type.
    question: "Name the fruit-flavoured little gremlin who knocks stuff off tables just to watch it fall 😼🍈",
    answers: [
      "cantaloupe", "cantalope", "cantolope", "cantelope", "canteloupe", "cantaloup", "cantelop", "cantalop",
      "canta loupe", "cantaloupe the cat"
    ],
    wrong: [
      "Nice try, imposter 🕵️",
      "Hiss! Wrong answer 😾",
      "Hmm… are you SURE you're Samantha? 🤨",
      "He would be so offended right now 🙀",
      "One more try, cutie 🥺"
    ]
  },

  // Photos from Teams (Downloads/Image*.jpg), resized into birthday/photos/.
  // Captions show under each photo; `back` is the note on the back when she taps it.
  memories: [
    { photo: "photos/photo-01.jpg", caption: "All dressed up 🎄", date: "", back: "Look at us! You looked absolutely stunning." },
    { video: "photos/video-01.mp4", caption: "Press play 🎥", date: "" },
    { photo: "photos/photo-08.jpg", caption: "Sailing days ⛵", date: "", back: "Sun, water, and you. Perfect day." },
    { photo: "photos/photo-04.jpg", caption: "Paddleboard crew", date: "", back: "Best kind of day: sunshine, a lake, and you." },
    { photo: "photos/photo-05.jpg", caption: "Queen of the lake", date: "", back: "Queen of the lake, and queen of my heart 👑" },
    { photo: "photos/photo-13.jpg", caption: "Haunt at Wonderland 👻", date: "", back: "I'll hold your hand through any haunted house 👻" },
    { photo: "photos/photo-11.jpg", caption: "Glow-in-the-dark adventures", date: "", back: "Even in the dark, you light everything up ✨" },
    { photo: "photos/photo-12.jpg", caption: "Pulling the sword 🗡️", date: "", back: "Clearly the chosen one 🗡️" },
    { photo: "photos/photo-07.jpg", caption: "Nap champion 😴", date: "", back: "My favourite cozy girl (and her blanket buddy)." },
    { photo: "photos/photo-06.jpg", caption: "The whole crew", date: "", back: "So many people who love you, and I'm the luckiest one of them." },
    { photo: "photos/photo-10.jpg", caption: "Family time", date: "", back: "Every day with your people is a good day." },
    { photo: "photos/photo-03.jpg", caption: "Getting festive", date: "", back: "Your holiday spirit makes everything feel like home 🎄" },
    { photo: "photos/photo-cat.jpg", caption: "Cantaloupe 🍈", date: "", back: "The fruit-flavoured gremlin himself. Tackling his football like a pro 🏈😼" }
  ],

  letter: {
    greeting: "Happy Birthday, my love,",
    // ✏️ ERIK: DRAFT — rewrite in your own words.
    paragraphs: [
      "Twenty-four looks really good on you. I wanted to make you something you could open again whenever you want... a little scrapbook of us, made just for you.",
      "This year I thought I'd make you something I am good at, you may have the crafty artistic talent, but I can do something similar with the internet😌",
      "Thank you for matching my energy, for putting up with all my flaws, and for making ordinary days feel like the best ones. I love who I am when I'm with you.",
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
      // ✏️ ERIK: your perks.
      body: "Holiday upgrade unlocked: hot chocolate on demand, unlimited Christmas movie picks, and I wrap all the gifts.",
      link: "https://www.instagram.com/reel/De77gZYKxhB/",
      linkText: "The video that started it 🎬"
    },
    {
      title: "Your electric blanket! 🔌🛏️",
      // ✏️ ERIK: say where it's hidden / wrapped.
      body: "No more cold toes this winter. Go look under the tree 🎄",
      photo: null,
      final: true
    }
  ],

  // Music starts when she gets past the secret question; the 🎶 button opens the controls.
  // Our own song file (plays in full). Set to null to drop it.
  music: "../DashBoard/Our%20Relationship%20So%20Far/music/Ordinary%20.mp3",
  musicTitle: "Ordinary",

  // Spotify songs: { url: <share link>, title: <name shown in the list> }. Plays after `music`, in order
  // (or shuffled). Full songs if she's logged into Spotify in the browser; otherwise 30-second previews.
  spotify: [
    { url: "https://open.spotify.com/track/1Tj2BTNIMWcxmlixm3P06c", title: "Elements" },
    { url: "https://open.spotify.com/track/1g5i1byPHCxk4SimWBIvg7", title: "Barefoot Hearts" },
    { url: "https://open.spotify.com/track/3vWCKiZLjjFd2ECYl8HVnc", title: "Dawn" },
    { url: "https://open.spotify.com/track/7ETIZFr7163zFcz3RxKk5O", title: "The First Time" },
    { url: "https://open.spotify.com/track/020UjitYfNBmDvriLukdBu", title: "Your Nonsense Makes Sense" }
  ]
};
