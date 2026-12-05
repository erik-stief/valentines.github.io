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

  // Photos from Teams (Downloads/Image*.jpg), resized into birthday/photos/.
  // ✏️ ERIK: captions describe the photo; rewrite the `back` notes and add dates if you like.
  memories: [
    { photo: "photos/photo-01.jpg", caption: "All dressed up 🎄", date: "", back: "✏️ ERIK: Look at us! You looked absolutely stunning that night." },
    { video: "photos/video-01.mp4", caption: "Press play 🎥", date: "" },
    { photo: "photos/photo-08.jpg", caption: "Sailing days ⛵", date: "", back: "✏️ ERIK: Sun, water, and you. Perfect day." },
    { photo: "photos/photo-04.jpg", caption: "Paddleboard crew", date: "", back: "✏️ ERIK: a line about this day on the lake." },
    { photo: "photos/photo-05.jpg", caption: "Queen of the lake", date: "", back: "✏️ ERIK: a line about this photo." },
    { photo: "photos/photo-13.jpg", caption: "Haunt at Wonderland 👻", date: "", back: "✏️ ERIK: You were braver than me (maybe)." },
    { photo: "photos/photo-11.jpg", caption: "Glow-in-the-dark adventures", date: "", back: "✏️ ERIK: a line about this night." },
    { photo: "photos/photo-12.jpg", caption: "Pulling the sword 🗡️", date: "", back: "✏️ ERIK: Clearly the chosen one." },
    { photo: "photos/photo-07.jpg", caption: "Nap champion 😴", date: "", back: "✏️ ERIK: My favourite cozy girl (and her blanket buddy)." },
    { photo: "photos/photo-06.jpg", caption: "The whole crew", date: "", back: "✏️ ERIK: a line about everyone who loves you." },
    { photo: "photos/photo-10.jpg", caption: "Family time", date: "", back: "✏️ ERIK: a line about this day." },
    { photo: "photos/photo-03.jpg", caption: "Getting festive", date: "", back: "✏️ ERIK: a line about this one." },
    { photo: P + "Milo.png", caption: "Favourite photo", date: "", back: "This is my favourite photo of us, we will have to recreate it with our own dog someday." }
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

  // 🎶 button in the corner opens the "Our songs" panel. Nothing plays until she taps.
  // Our own song file (plays in full). Set to null to drop it.
  music: "../DashBoard/Our%20Relationship%20So%20Far/music/Ordinary%20.mp3",
  musicTitle: "Ordinary",

  // ✏️ ERIK: paste Spotify share links (songs, albums or playlists), one per line.
  // Full songs play if she's logged into Spotify in the browser; otherwise 30-second previews.
  spotify: [
    "https://open.spotify.com/track/1Tj2BTNIMWcxmlixm3P06c", // Elements
    "https://open.spotify.com/track/1g5i1byPHCxk4SimWBIvg7", // Barefoot Hearts
    "https://open.spotify.com/track/3vWCKiZLjjFd2ECYl8HVnc", // Dawn
    "https://open.spotify.com/track/7ETIZFr7163zFcz3RxKk5O", // The First Time
    "https://open.spotify.com/track/020UjitYfNBmDvriLukdBu"  // Your Nonsense Makes Sense
  ]
};
