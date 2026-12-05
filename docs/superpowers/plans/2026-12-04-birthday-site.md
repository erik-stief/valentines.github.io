# Samantha's Birthday Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a cozy-scrapbook birthday journey (gate → cake → memories → letter → scratch-card gifts → blooming-bouquet finale → hub) at `/birthday/` on the existing GitHub Pages repo.

**Architecture:** One static `birthday/index.html` with a `<section data-screen>` per screen; `js/app.js` is a tiny router that shows one section at a time, persists progress in `localStorage`, and calls each screen's init once via `App.register(name, initFn)`. Pure logic (answer matching, countdown math, routing, scratch coverage, content validation) lives in `js/logic.js`, UMD-wrapped so Node can unit-test it. All personal content is in `birthday/content.js`.

**Tech Stack:** Vanilla HTML/CSS/JS (ES5-compatible style, no build), Google Fonts (Caveat, Patrick Hand, Homemade Apple), Web Audio API, Canvas 2D, Node 24 `node:test` for logic tests, headless Edge for screenshots, `python -m http.server` for local serving.

**Spec:** `docs/superpowers/specs/2026-12-04-birthday-site-design.md`

## Global Constraints

- Static files only; no build step; no JS libraries/CDNs except Google Fonts CSS.
- Do not modify anything outside `birthday/`, `tests/birthday/`, and `docs/`.
- Name: `Samantha`; age: `24`; unlock: `2026-12-05T00:00:00-05:00` (Eastern).
- All user-visible content strings come from `window.CONTENT` and are inserted with `textContent` (never `innerHTML` with content values).
- Mobile-first at 390×844; content max-width 720px.
- Respect `prefers-reduced-motion` (fade only, no confetti/hearts).
- Test flags: `?skip`, `?reset`, `?now=<ISO>`, `?screen=<name>`.
- localStorage key: `bday-state`, value `{"done": bool, "current": string|null}`.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Shared verification recipe (used by every UI task)

Start a server once (background) from repo root:

```bash
cd /c/projects/valentines.github.io && python -m http.server 8765
```

Screenshot helper (bash). `$SHOTS` is the session scratchpad directory:

```bash
shot() { # usage: shot <name> "<query>" [width,height]
  "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu \
    --user-data-dir="$SHOTS/profile-$1" --window-size="${3:-390,844}" --virtual-time-budget=5000 \
    --screenshot="$SHOTS/$1.png" "http://localhost:8765/birthday/$2" 2>/dev/null
}
```

Then view `$SHOTS/<name>.png` with the Read tool. Each headless run uses a fresh profile, so localStorage starts empty.

---

### Task 1: Pure logic module + unit tests

**Files:**
- Create: `birthday/js/logic.js`
- Test: `tests/birthday/logic.test.js`

**Interfaces:**
- Produces (global `window.BdayLogic` in browser, `module.exports` in Node):
  - `SCREENS: string[]` = `['gate','cake','memories','letter','gifts','finale']`
  - `normalizeAnswer(s: any): string`
  - `isCorrect(input: string, answers: string[]): boolean`
  - `timeParts(ms: number): {done, days, hours, minutes, seconds}`
  - `nextScreen(current: string): string|null`
  - `parseFlags(search: string): {skip: bool, reset: bool, now: Date|null, screen: string|null}`
  - `startScreen(state: {done, current}, flags): string`
  - `pickToExtinguish(lit: number[], rand?: () => number): number[]` (3–5 items, or all if fewer)
  - `clearedFraction(rgba: Uint8ClampedArray, step?: number): number` (0..1, fraction of sampled pixels with alpha 0)
  - `validateContent(c: object): string[]` (error messages; empty = valid)

- [ ] **Step 1: Write the failing tests**

Create `tests/birthday/logic.test.js`:

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../../birthday/js/logic.js');

test('normalizeAnswer strips case, accents, punctuation and extra spaces', () => {
  assert.equal(L.normalizeAnswer('  Café   Olé!! '), 'cafe ole');
  assert.equal(L.normalizeAnswer(null), '');
});

test('isCorrect matches any listed answer after normalization', () => {
  assert.equal(L.isCorrect(' MILO! ', ['milo', 'milo the dog']), true);
  assert.equal(L.isCorrect('milo the  dog', ['milo', 'Milo the dog']), true);
  assert.equal(L.isCorrect('rex', ['milo']), false);
});

test('isCorrect rejects empty input even if an answer is empty', () => {
  assert.equal(L.isCorrect('   ', ['']), false);
});

test('timeParts splits milliseconds into d/h/m/s', () => {
  const ms = ((1 * 86400) + (2 * 3600) + (3 * 60) + 4) * 1000 + 500;
  assert.deepEqual(L.timeParts(ms), { done: false, days: 1, hours: 2, minutes: 3, seconds: 4 });
});

test('timeParts is done at zero or negative', () => {
  assert.equal(L.timeParts(0).done, true);
  assert.deepEqual(L.timeParts(-5000), { done: true, days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test('nextScreen walks the journey and stops at finale', () => {
  assert.equal(L.nextScreen('gate'), 'cake');
  assert.equal(L.nextScreen('gifts'), 'finale');
  assert.equal(L.nextScreen('finale'), null);
  assert.equal(L.nextScreen('hub'), null);
});

test('parseFlags reads skip/reset/now/screen', () => {
  const f = L.parseFlags('?skip&now=2026-12-04T23:59:50-05:00&screen=letter');
  assert.equal(f.skip, true);
  assert.equal(f.reset, false);
  assert.equal(f.now.toISOString(), '2026-12-05T04:59:50.000Z');
  assert.equal(f.screen, 'letter');
});

test('parseFlags ignores invalid now and unknown screen', () => {
  const f = L.parseFlags('?now=garbage&screen=nope&reset');
  assert.equal(f.now, null);
  assert.equal(f.screen, null);
  assert.equal(f.reset, true);
});

test('startScreen picks the right entry point', () => {
  const none = { skip: false, reset: false, now: null, screen: null };
  assert.equal(L.startScreen({ done: false, current: null }, none), 'gate');
  assert.equal(L.startScreen({ done: false, current: null }, { ...none, skip: true }), 'cake');
  assert.equal(L.startScreen({ done: false, current: 'memories' }, none), 'memories');
  assert.equal(L.startScreen({ done: false, current: 'bogus' }, none), 'gate');
  assert.equal(L.startScreen({ done: true, current: 'finale' }, none), 'hub');
  assert.equal(L.startScreen({ done: true, current: null }, { ...none, screen: 'cake' }), 'cake');
});

test('pickToExtinguish takes 3-5 distinct candles from the lit list', () => {
  const lit = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  assert.deepEqual(L.pickToExtinguish(lit, () => 0), [0, 1, 2]);
  assert.deepEqual(L.pickToExtinguish(lit, () => 0.99), [9, 8, 7, 6, 5]);
  assert.deepEqual(L.pickToExtinguish([4, 7], () => 0).sort(), [4, 7]);
  assert.deepEqual(lit, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 'input not mutated');
});

test('clearedFraction counts transparent pixels', () => {
  const px = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 255]);
  assert.equal(L.clearedFraction(px, 1), 0.5);
  assert.equal(L.clearedFraction(new Uint8ClampedArray(0), 1), 0);
});

test('validateContent accepts good content and flags problems', () => {
  const good = {
    name: 'Samantha', age: 24, unlockAt: '2026-12-05T00:00:00-05:00',
    secret: { question: 'q', answers: ['a'] },
    memories: [{ photo: 'x.jpg' }],
    letter: { paragraphs: ['hi'] },
    gifts: [{ title: 'a' }, { title: 'b', final: true }]
  };
  assert.deepEqual(L.validateContent(good), []);
  const bad = { ...good, gifts: [{ title: 'a' }] };
  assert.ok(L.validateContent(bad).some(m => m.includes('final')));
  assert.deepEqual(L.validateContent(undefined), ['window.CONTENT is missing']);
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd /c/projects/valentines.github.io && node --test tests/birthday/logic.test.js`
Expected: FAIL with `Cannot find module '../../birthday/js/logic.js'`.

- [ ] **Step 3: Implement `birthday/js/logic.js`**

```js
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BdayLogic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SCREENS = ['gate', 'cake', 'memories', 'letter', 'gifts', 'finale'];
  var ALL = SCREENS.concat(['hub']);

  function normalizeAnswer(s) {
    return String(s == null ? '' : s)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function isCorrect(input, answers) {
    var n = normalizeAnswer(input);
    if (!n) return false;
    return (answers || []).some(function (a) { return normalizeAnswer(a) === n; });
  }

  function timeParts(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    return {
      done: ms <= 0,
      days: Math.floor(total / 86400),
      hours: Math.floor((total % 86400) / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60
    };
  }

  function nextScreen(current) {
    var i = SCREENS.indexOf(current);
    return (i < 0 || i === SCREENS.length - 1) ? null : SCREENS[i + 1];
  }

  function parseFlags(search) {
    var p = new URLSearchParams(search || '');
    var now = p.get('now') ? new Date(p.get('now')) : null;
    if (now && isNaN(now.getTime())) now = null;
    var screen = p.get('screen');
    return {
      skip: p.has('skip'),
      reset: p.has('reset'),
      now: now,
      screen: ALL.indexOf(screen) >= 0 ? screen : null
    };
  }

  function startScreen(state, flags) {
    if (flags.screen) return flags.screen;
    if (state.done) return 'hub';
    var cur = SCREENS.indexOf(state.current) > 0 ? state.current : 'gate';
    if (cur === 'gate' && flags.skip) return 'cake';
    return cur;
  }

  function pickToExtinguish(lit, rand) {
    rand = rand || Math.random;
    var pool = lit.slice();
    var n = Math.min(pool.length, 3 + Math.floor(rand() * 3));
    var out = [];
    while (out.length < n) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    return out;
  }

  function clearedFraction(rgba, step) {
    step = step || 4;
    var total = 0, clear = 0;
    for (var i = 3; i < rgba.length; i += 4 * step) {
      total++;
      if (rgba[i] === 0) clear++;
    }
    return total ? clear / total : 0;
  }

  function validateContent(c) {
    if (!c) return ['window.CONTENT is missing'];
    var e = [];
    if (!c.name) e.push('name is missing');
    if (!(c.age > 0)) e.push('age must be a positive number');
    if (!c.unlockAt || isNaN(new Date(c.unlockAt).getTime())) e.push('unlockAt must be an ISO date string');
    if (!c.secret || !c.secret.question || !(c.secret.answers || []).length) e.push('secret.question and secret.answers are required');
    if (!(c.memories || []).length) e.push('memories should have at least one entry');
    if (!c.letter || !(c.letter.paragraphs || []).length) e.push('letter.paragraphs is required');
    var gifts = c.gifts || [];
    if (!gifts.length) e.push('gifts is required');
    if (gifts.filter(function (g) { return g.final; }).length !== 1) e.push('exactly one gift must have final: true');
    return e;
  }

  return {
    SCREENS: SCREENS,
    normalizeAnswer: normalizeAnswer,
    isCorrect: isCorrect,
    timeParts: timeParts,
    nextScreen: nextScreen,
    parseFlags: parseFlags,
    startScreen: startScreen,
    pickToExtinguish: pickToExtinguish,
    clearedFraction: clearedFraction,
    validateContent: validateContent
  };
});
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd /c/projects/valentines.github.io && node --test tests/birthday/logic.test.js`
Expected: `# pass 12`, `# fail 0`.

- [ ] **Step 5: Commit**

```bash
git add birthday/js/logic.js tests/birthday/logic.test.js
git commit -m "birthday: pure logic module with tests

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Shell — HTML, base scrapbook CSS, content.js, router, hub, music

**Files:**
- Create: `birthday/index.html`, `birthday/css/scrapbook.css`, `birthday/content.js`, `birthday/js/app.js`

**Interfaces:**
- Consumes: `window.BdayLogic` (Task 1).
- Produces:
  - `window.CONTENT` (shape below).
  - `window.App = { flags, now(): Date, register(name, initFn(sectionEl)), show(name), next(fromName) }`.
  - Each section fires a `screen:show` CustomEvent on itself every time it is shown (after its init has run once).
  - Markup conventions: `.next[data-from="<screen>"]` advances the journey (or returns to hub once done); `[data-go="<screen>"]` jumps; `[data-name]` elements get `CONTENT.name`.
  - Script insertion point in `index.html`: the line `<!-- screen scripts -->`; later tasks insert their `<script>` tags directly above it.
  - CSS shared classes: `.page`, `.btn`, `.hint`, `.tape` (+ `.pink|.sage|.mustard`, `--r` rotation var), CSS vars `--paper --card --ink --muted --pink --sage --mustard --rose --hand --body --sig`, keyframes `fadeIn`.

- [ ] **Step 1: Create `birthday/content.js`**

```js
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
```

- [ ] **Step 2: Create `birthday/index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Happy Birthday, Samantha ❤️</title>
  <link rel="icon" href="../resources/fav.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Homemade+Apple&family=Patrick+Hand&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/scrapbook.css">
</head>
<body>
  <button id="music-toggle" class="music-toggle" aria-label="Play music" hidden>🔈</button>
  <main>
    <section class="screen page" data-screen="gate">
      <span class="tape pink" style="--r:-6deg; left:10%"></span>
      <span class="tape sage" style="--r:5deg; right:10%"></span>
      <div class="countdown">
        <h1>Hey <span data-name></span>… your birthday starts in</h1>
        <div class="units">
          <div><b data-unit="days">0</b><small>days</small></div>
          <div><b data-unit="hours">00</b><small>hours</small></div>
          <div><b data-unit="minutes">00</b><small>min</small></div>
          <div><b data-unit="seconds">00</b><small>sec</small></div>
        </div>
        <p class="hint">No peeking 👀</p>
      </div>
      <form class="question sticky" hidden>
        <p class="q-label">First, prove it's really you:</p>
        <p class="q-text"></p>
        <input type="text" name="answer" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer">
        <button type="submit" class="btn">Let me in 💌</button>
        <p class="q-msg" aria-live="polite"></p>
      </form>
    </section>

    <section class="screen page" data-screen="cake">
      <span class="tape mustard" style="--r:-4deg; left:38%"></span>
      <h1>Make a wish, <span data-name></span> 🎂</h1>
      <div class="cake-wrap">
        <div class="candles"></div>
        <div class="cake">
          <div class="tier top"></div>
          <div class="tier bottom"></div>
          <div class="plate"></div>
        </div>
      </div>
      <p class="cake-msg" aria-live="polite">Close your eyes, make a wish…</p>
      <button class="btn blow-btn">Make a wish &amp; blow 🌬️</button>
      <div class="after" hidden>
        <h2 class="party-text">Happy Birthday <span data-name></span>! 🎉</h2>
        <button class="btn next" data-from="cake">Next page →</button>
      </div>
    </section>

    <section class="screen page" data-screen="memories">
      <span class="tape pink" style="--r:3deg; left:40%"></span>
      <h1>Our little scrapbook 📸</h1>
      <p class="hint">Swipe → · tap a photo to flip it</p>
      <div class="reel"></div>
      <button class="btn next" data-from="memories">Next page →</button>
    </section>

    <section class="screen page" data-screen="letter">
      <button class="envelope" aria-label="Open the letter">
        <span class="env-body"></span><span class="env-flap"></span><span class="env-heart">❤</span>
      </button>
      <p class="hint env-hint">Tap to open 💌</p>
      <article class="letter lined" hidden>
        <h2 class="greeting"></h2>
        <div class="paras"></div>
        <p class="closing"></p>
        <p class="signature"></p>
      </article>
      <button class="btn next" data-from="letter" hidden>Next page →</button>
    </section>

    <section class="screen page" data-screen="gifts">
      <span class="tape sage" style="--r:-3deg; left:40%"></span>
      <h1>A few little coupons 🎁</h1>
      <p class="hint">Scratch them with your finger ✨</p>
      <div class="coupons"></div>
      <button class="btn next" data-from="gifts" hidden>One more thing →</button>
    </section>

    <section class="screen page" data-screen="finale">
      <div class="bouquet-slot"></div>
      <h1 class="finale-text">I love you, <span data-name></span> ❤️</h1>
      <button class="btn" data-go="hub">Read it all again</button>
      <div class="hearts" aria-hidden="true"></div>
    </section>

    <section class="screen page" data-screen="hub">
      <span class="tape pink" style="--r:-5deg; left:12%"></span>
      <span class="tape mustard" style="--r:4deg; right:12%"></span>
      <h1><span data-name></span>'s birthday scrapbook</h1>
      <p class="hint">Pick a page ❤️</p>
      <div class="hub-grid">
        <button class="sticker" data-go="cake">🎂<span>The cake</span></button>
        <button class="sticker" data-go="memories">📸<span>Memories</span></button>
        <button class="sticker" data-go="letter">💌<span>Your letter</span></button>
        <button class="sticker" data-go="gifts">🎁<span>Coupons</span></button>
        <button class="sticker" data-go="finale">💐<span>Flowers</span></button>
      </div>
    </section>
  </main>

  <script src="js/logic.js"></script>
  <script src="content.js"></script>
  <script src="js/app.js"></script>
  <!-- screen scripts -->
</body>
</html>
```

- [ ] **Step 3: Create `birthday/css/scrapbook.css` (base styles)**

```css
:root {
  --paper: #f3e9d7; --card: #fffaf0; --ink: #4a3b2f; --muted: #8a7563;
  --pink: #f4a7b9; --sage: #b7c9a8; --mustard: #e8c26a; --rose: #e07a7a;
  --hand: 'Caveat', cursive; --body: 'Patrick Hand', 'Comic Sans MS', cursive; --sig: 'Homemade Apple', cursive;
}
* { box-sizing: border-box; }
[hidden] { display: none !important; }
html, body { margin: 0; }
body {
  font-family: var(--body); color: var(--ink); font-size: 1.15rem; line-height: 1.5;
  background-color: var(--paper);
  background-image:
    radial-gradient(rgba(120, 90, 60, .07) 1px, transparent 1px),
    radial-gradient(rgba(120, 90, 60, .05) 1px, transparent 1px);
  background-size: 7px 7px, 13px 13px;
  background-position: 0 0, 3px 5px;
  min-height: 100vh;
  overflow-x: hidden;
}
main { max-width: 720px; margin: 0 auto; padding: 18px 12px 40px; }
h1, h2 { font-family: var(--hand); font-weight: 700; line-height: 1.1; margin: .2em 0 .4em; }
h1 { font-size: 2.4rem; }
h2 { font-size: 2rem; }
.hint { color: var(--muted); font-size: 1rem; margin: 0 0 .5em; }

.screen { display: none; }
.screen.active { display: block; animation: flipIn .6s ease both; }
.page {
  position: relative; background: var(--card); border-radius: 6px;
  padding: 34px 20px 28px; text-align: center;
  box-shadow: 0 1px 0 rgba(0, 0, 0, .04), 0 10px 30px rgba(74, 59, 47, .15);
  min-height: calc(100vh - 58px);
}
@keyframes flipIn {
  from { opacity: 0; transform: perspective(1200px) rotateY(-14deg) translateX(24px); transform-origin: left center; }
  to { opacity: 1; transform: none; }
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

.btn {
  display: inline-block; font-family: var(--hand); font-size: 1.6rem; font-weight: 700; color: #fff;
  background: var(--rose); border: 2px dashed rgba(255, 255, 255, .7); border-radius: 999px;
  padding: 8px 26px; margin: 18px auto 0; cursor: pointer;
  box-shadow: 0 4px 0 #b85c5c; transition: transform .15s, box-shadow .15s;
}
.btn:active { transform: translateY(3px); box-shadow: 0 1px 0 #b85c5c; }
.btn:disabled { opacity: .6; cursor: default; }

.tape {
  position: absolute; top: -12px; width: 96px; height: 28px; z-index: 2; opacity: .85;
  transform: rotate(var(--r, -4deg));
  background: repeating-linear-gradient(45deg, rgba(255, 255, 255, .35) 0 6px, transparent 6px 12px), var(--tape, var(--pink));
}
.tape.pink { --tape: var(--pink); }
.tape.sage { --tape: var(--sage); }
.tape.mustard { --tape: var(--mustard); }

.music-toggle {
  position: fixed; top: 10px; right: 10px; z-index: 50; width: 44px; height: 44px; border-radius: 50%;
  border: none; background: var(--card); box-shadow: 0 3px 10px rgba(0, 0, 0, .15); font-size: 1.3rem; cursor: pointer;
}

.hub-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 18px; margin-top: 24px; }
.sticker {
  font-size: 2.6rem; background: #fff; border: none; padding: 18px 8px 12px; border-radius: 4px; cursor: pointer;
  box-shadow: 0 6px 16px rgba(74, 59, 47, .18); transform: rotate(var(--r, 0deg)); transition: transform .2s;
}
.sticker span { display: block; font-family: var(--hand); font-size: 1.5rem; color: var(--ink); }
.sticker:nth-child(odd) { --r: -2.5deg; }
.sticker:nth-child(even) { --r: 2deg; }
.sticker:last-child:nth-child(odd) { grid-column: span 2; justify-self: center; width: 50%; }
.sticker:hover { transform: rotate(0) scale(1.04); }

@media (prefers-reduced-motion: reduce) {
  .screen.active { animation: fadeIn .3s ease both; }
  *, *::before, *::after { transition-duration: .01ms !important; }
}
```

- [ ] **Step 4: Create `birthday/js/app.js`**

```js
(function () {
  'use strict';
  var L = window.BdayLogic, C = window.CONTENT;
  var KEY = 'bday-state';
  var flags = L.parseFlags(location.search);
  if (flags.reset) { try { localStorage.removeItem(KEY); } catch (e) {} }
  L.validateContent(C).forEach(function (msg) { console.error('[content.js] ' + msg); });

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === 'object') return { done: !!s.done, current: s.current || null };
    } catch (e) {}
    return { done: false, current: null };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var state = load();
  var bootReal = Date.now();
  var inits = {}, inited = {};

  function sectionEl(name) { return document.querySelector('[data-screen="' + name + '"]'); }

  function relabelNextButtons() {
    if (!state.done) return;
    document.querySelectorAll('.next').forEach(function (b) { b.textContent = '← Back to our scrapbook'; });
  }

  var App = {
    flags: flags,
    now: function () {
      return flags.now ? new Date(flags.now.getTime() + (Date.now() - bootReal)) : new Date();
    },
    register: function (name, init) { inits[name] = init; },
    show: function (name) {
      var el = sectionEl(name);
      if (!el) { console.error('No screen named ' + name); return; }
      document.querySelectorAll('[data-screen]').forEach(function (s) { s.classList.toggle('active', s === el); });
      document.body.dataset.screen = name;
      window.scrollTo(0, 0);
      if (!inited[name] && inits[name]) { inited[name] = true; inits[name](el); }
      if (name === 'finale') state.done = true;
      if (name !== 'hub' && !state.done) state.current = name;
      save();
      relabelNextButtons();
      el.dispatchEvent(new CustomEvent('screen:show'));
    },
    next: function (from) {
      if (state.done) { App.show('hub'); return; }
      var n = L.nextScreen(from);
      if (n) App.show(n);
    }
  };
  window.App = App;

  document.addEventListener('click', function (e) {
    var nextBtn = e.target.closest('.next');
    if (nextBtn) { App.next(nextBtn.dataset.from); return; }
    var go = e.target.closest('[data-go]');
    if (go) App.show(go.dataset.go);
  });

  function setupMusic() {
    var btn = document.getElementById('music-toggle');
    if (!C || !C.music) return;
    var audio = new Audio(C.music);
    audio.loop = true;
    btn.hidden = false;
    btn.addEventListener('click', function () {
      if (audio.paused) {
        audio.play().then(function () {
          btn.textContent = '🔊'; btn.setAttribute('aria-label', 'Mute music');
        }).catch(function (err) { console.error('Music failed to play', err); });
      } else {
        audio.pause();
        btn.textContent = '🔈'; btn.setAttribute('aria-label', 'Play music');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-name]').forEach(function (n) { n.textContent = C ? C.name : ''; });
    setupMusic();
    App.show(L.startScreen(state, flags));
  });
})();
```

- [ ] **Step 5: Verify**

Start the server (background) and take screenshots:

```bash
shot hub "?screen=hub"
shot gate "?reset"
```

Expected: `hub.png` shows a cream page with washi tape, "Samantha's birthday scrapbook" in Caveat, 5 polaroid-ish stickers (last centered), and a 🔈 button top-right. `gate.png` shows a page with the "Hey Samantha…" heading and four `0/00` boxes (gate JS doesn't exist yet). No content.js errors expected; run `node --test tests/birthday/logic.test.js` still passes.

- [ ] **Step 6: Commit**

```bash
git add birthday/index.html birthday/css/scrapbook.css birthday/content.js birthday/js/app.js
git commit -m "birthday: page shell, scrapbook styles, router, hub, content file

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Gate — countdown + secret question

**Files:**
- Create: `birthday/js/gate.js`
- Modify: `birthday/index.html` (add script tag above `<!-- screen scripts -->`), `birthday/css/scrapbook.css` (append)

**Interfaces:**
- Consumes: `App.register`, `App.now()`, `App.next('gate')`, `BdayLogic.timeParts`, `BdayLogic.isCorrect`, `CONTENT.unlockAt`, `CONTENT.secret`.

- [ ] **Step 1: Create `birthday/js/gate.js`**

```js
App.register('gate', function (el) {
  'use strict';
  var C = window.CONTENT, L = window.BdayLogic;
  var unlock = new Date(C.unlockAt);
  var countdown = el.querySelector('.countdown');
  var form = el.querySelector('.question');
  var input = form.querySelector('input');
  var msg = form.querySelector('.q-msg');
  var wrong = (C.secret.wrong && C.secret.wrong.length) ? C.secret.wrong : ['Nope! Try again 😜'];
  var wrongIdx = 0, timer = null;
  form.querySelector('.q-text').textContent = C.secret.question;

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function setUnit(name, v) { el.querySelector('[data-unit="' + name + '"]').textContent = v; }

  function tick() {
    var p = L.timeParts(unlock.getTime() - App.now().getTime());
    if (p.done) {
      if (timer) clearInterval(timer);
      countdown.hidden = true;
      form.hidden = false;
      return true;
    }
    setUnit('days', p.days);
    setUnit('hours', pad(p.hours));
    setUnit('minutes', pad(p.minutes));
    setUnit('seconds', pad(p.seconds));
    return false;
  }
  if (!tick()) timer = setInterval(tick, 1000);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (L.isCorrect(input.value, C.secret.answers)) {
      msg.textContent = "It's really you! 🥳";
      input.disabled = true;
      setTimeout(function () { App.next('gate'); }, 800);
      return;
    }
    msg.textContent = wrong[wrongIdx++ % wrong.length];
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
  });
});
```

- [ ] **Step 2: Add script tag** — in `birthday/index.html`, replace `  <!-- screen scripts -->` with:

```html
  <script src="js/gate.js"></script>
  <!-- screen scripts -->
```

- [ ] **Step 3: Append gate CSS to `birthday/css/scrapbook.css`**

```css
/* ---------- Gate ---------- */
.countdown h1 { margin-top: 30px; }
.units { display: flex; justify-content: center; gap: 10px; margin: 26px 0; }
.units div {
  background: #fff; width: 72px; padding: 10px 4px 6px;
  box-shadow: 0 4px 12px rgba(74, 59, 47, .15); transform: rotate(var(--r, 0deg));
}
.units div:nth-child(1) { --r: -3deg; }
.units div:nth-child(2) { --r: 2deg; }
.units div:nth-child(3) { --r: -1.5deg; }
.units div:nth-child(4) { --r: 3deg; }
.units b { display: block; font-family: var(--hand); font-size: 2.4rem; line-height: 1; }
.units small { color: var(--muted); font-size: .9rem; }
.sticky {
  background: #fff3a8; max-width: 340px; margin: 40px auto 0; padding: 26px 20px 18px;
  box-shadow: 0 10px 20px rgba(0, 0, 0, .15); transform: rotate(-1.5deg);
  animation: fadeIn .6s ease both;
}
.q-label { margin: 0; color: var(--muted); }
.q-text { font-family: var(--hand); font-size: 1.8rem; line-height: 1.15; margin: .2em 0 .6em; }
.sticky input {
  width: 100%; font: inherit; font-size: 1.3rem; padding: 8px 10px; text-align: center; outline: none;
  border: none; border-bottom: 2px dashed var(--ink); background: transparent; color: var(--ink);
}
.q-msg { min-height: 1.5em; color: var(--rose); margin: 10px 0 0; }
.shake { animation: shake .4s; }
@keyframes shake {
  0%, 100% { transform: rotate(-1.5deg) translateX(0); }
  25% { transform: rotate(-1.5deg) translateX(-8px); }
  75% { transform: rotate(-1.5deg) translateX(8px); }
}
```

- [ ] **Step 4: Verify**

```bash
shot gate-count "?now=2026-12-04T22:30:00-05:00"
shot gate-question "?now=2026-12-05T00:00:05-05:00"
```

Expected: `gate-count.png` shows `0 days 01 hours 30 min 00 sec` (±1s). `gate-question.png` shows the yellow sticky note with the Milo question and input. Manually (in a real browser at `http://localhost:8765/birthday/?reset&now=2026-12-04T23:59:55-05:00`): countdown hits zero after ~5s and flips to the question; a wrong answer shows "Nice try, imposter 🕵️" with a shake; "Milo" advances to the cake page (blank until Task 4).

- [ ] **Step 5: Commit**

```bash
git add birthday/js/gate.js birthday/index.html birthday/css/scrapbook.css
git commit -m "birthday: countdown gate and secret question

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Confetti + cake with mic blow detection

**Files:**
- Create: `birthday/js/confetti.js`, `birthday/js/cake.js`
- Modify: `birthday/index.html`, `birthday/css/scrapbook.css`

**Interfaces:**
- Consumes: `App.register`, `BdayLogic.pickToExtinguish`, `CONTENT.age`.
- Produces: `window.Confetti.burst({count?: number, x?: number, y?: number})` (viewport px; no-op under reduced motion). Used by Tasks 7 and 8.

- [ ] **Step 1: Create `birthday/js/confetti.js`**

```js
(function () {
  'use strict';
  var COLORS = ['#f4a7b9', '#b7c9a8', '#e8c26a', '#e07a7a', '#c9b6e4', '#8ecae6'];
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = null, ctx = null, parts = [], running = false;

  function resize() {
    var d = window.devicePixelRatio || 1;
    canvas.width = innerWidth * d;
    canvas.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function ensure() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }
  function frame() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(function (p) { return p.y < innerHeight + 30; });
    parts.forEach(function (p) {
      p.vy += 0.12; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (parts.length) requestAnimationFrame(frame);
    else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function burst(opts) {
    if (reduced) return;
    opts = opts || {};
    ensure();
    var n = opts.count || 160;
    var x = opts.x != null ? opts.x : innerWidth / 2;
    var y = opts.y != null ? opts.y : innerHeight / 3;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 7;
      parts.push({
        x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, c: COLORS[i % COLORS.length]
      });
    }
    if (!running) { running = true; requestAnimationFrame(frame); }
  }
  window.Confetti = { burst: burst };
})();
```

- [ ] **Step 2: Create `birthday/js/cake.js`**

```js
App.register('cake', function (el) {
  'use strict';
  var C = window.CONTENT, L = window.BdayLogic;
  var holder = el.querySelector('.candles');
  var msg = el.querySelector('.cake-msg');
  var blowBtn = el.querySelector('.blow-btn');
  var after = el.querySelector('.after');
  var THRESHOLD = 0.1, HOLD_MS = 300, COOLDOWN_MS = 450;
  var candles = [], finished = false, stream = null, audioCtx = null, raf = null;

  holder.style.setProperty('--cols', Math.min(12, Math.max(1, Math.ceil(C.age / 2))));
  for (var i = 0; i < C.age; i++) {
    var b = document.createElement('button');
    b.className = 'candle';
    b.setAttribute('aria-label', 'Candle ' + (i + 1));
    b.innerHTML = '<span class="flame"></span>';
    b.style.setProperty('--d', (Math.random() * 0.8).toFixed(2) + 's');
    holder.appendChild(b);
    candles.push(b);
  }

  function lit() {
    var out = [];
    candles.forEach(function (c, i) { if (!c.classList.contains('out')) out.push(i); });
    return out;
  }
  function stopMic() {
    if (raf) cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    if (audioCtx) audioCtx.close();
    stream = null; audioCtx = null; raf = null;
  }
  function finish() {
    if (finished) return;
    finished = true;
    stopMic();
    msg.textContent = 'Wish made ✨';
    blowBtn.hidden = true;
    after.hidden = false;
    window.Confetti.burst({ count: 220 });
  }
  function blowOut(indices) {
    indices.forEach(function (i) { candles[i].classList.add('out'); });
    var left = lit().length;
    if (!left) { finish(); return; }
    msg.textContent = left + (left === 1 ? ' candle' : ' candles') + ' to go…';
  }

  holder.addEventListener('click', function (e) {
    var c = e.target.closest('.candle');
    if (!c || c.classList.contains('out') || finished) return;
    blowOut([candles.indexOf(c)]);
  });

  blowBtn.addEventListener('click', function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AC) {
      msg.textContent = 'Tap the candles instead! 👆';
      return;
    }
    blowBtn.disabled = true;
    msg.textContent = 'Listening… blow! 🌬️';
    audioCtx = new AC();               // created inside the tap so iOS allows it
    if (audioCtx.resume) audioCtx.resume();
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
      stream = s;
      var an = audioCtx.createAnalyser();
      an.fftSize = 1024;
      audioCtx.createMediaStreamSource(s).connect(an);
      var buf = new Float32Array(an.fftSize), loudSince = 0, cooldownUntil = 0;
      (function loop(t) {
        an.getFloatTimeDomainData(buf);
        var sum = 0;
        for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var rms = Math.sqrt(sum / buf.length);
        if (rms > THRESHOLD && t > cooldownUntil) {
          if (!loudSince) loudSince = t;
          if (t - loudSince >= HOLD_MS) {
            blowOut(L.pickToExtinguish(lit()));
            loudSince = 0;
            cooldownUntil = t + COOLDOWN_MS;
          }
        } else if (rms <= THRESHOLD) {
          loudSince = 0;
        }
        if (!finished) raf = requestAnimationFrame(loop);
      })(performance.now());
    }).catch(function (err) {
      console.warn('Mic unavailable', err);
      stopMic();
      blowBtn.disabled = false;
      msg.textContent = 'No mic? No problem — tap the candles instead! 👆';
    });
  });
});
```

- [ ] **Step 3: Add script tags** — replace `  <!-- screen scripts -->` in `birthday/index.html` with:

```html
  <script src="js/confetti.js"></script>
  <script src="js/cake.js"></script>
  <!-- screen scripts -->
```

- [ ] **Step 4: Append cake + confetti CSS**

```css
/* ---------- Confetti ---------- */
.confetti-canvas { position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 100; }

/* ---------- Cake ---------- */
.cake-wrap { width: 300px; max-width: 100%; margin: 40px auto 10px; }
.candles {
  display: grid; grid-template-columns: repeat(var(--cols, 12), 22px);
  justify-content: center; row-gap: 2px; margin-bottom: -8px; position: relative; z-index: 1;
}
.candle { position: relative; width: 22px; height: 46px; padding: 0; border: none; background: none; cursor: pointer; }
.candle::before {
  content: ''; position: absolute; bottom: 0; left: 7px; width: 8px; height: 30px; border-radius: 2px;
  background: repeating-linear-gradient(-45deg, #fff 0 4px, var(--pink) 4px 8px);
  box-shadow: inset -1px 0 0 rgba(0, 0, 0, .08);
}
.flame {
  position: absolute; left: 5px; top: 0; width: 12px; height: 17px;
  border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
  background: radial-gradient(circle at 50% 70%, #fff6c2 0 25%, #ffd35c 45%, #ff8a3d 75%, transparent 76%);
  box-shadow: 0 0 12px 4px rgba(255, 190, 80, .45);
  transform-origin: 50% 100%;
  animation: flicker .5s ease-in-out var(--d, 0s) infinite alternate;
  transition: opacity .3s, transform .3s;
}
@keyframes flicker { from { transform: rotate(-4deg) scaleY(1); } to { transform: rotate(4deg) scaleY(1.12); } }
.candle.out .flame { opacity: 0; transform: scale(.2); animation: none; }
.candle.out::after {
  content: ''; position: absolute; left: 8px; top: 4px; width: 6px; height: 6px; border-radius: 50%;
  background: rgba(160, 160, 160, .6); animation: smoke 1.2s ease-out forwards;
}
@keyframes smoke { to { transform: translate(6px, -30px) scale(3); opacity: 0; } }
.tier { position: relative; margin: 0 auto; border-radius: 10px 10px 6px 6px; }
.tier.top { width: 230px; height: 70px; background: #fbe3e8; }
.tier.top::before {
  content: ''; position: absolute; top: 0; left: 0; right: 0; height: 24px; border-radius: 10px 10px 0 0;
  background:
    radial-gradient(circle at 10px 12px, var(--pink) 10px, transparent 11px) 0 0 / 20px 24px repeat-x,
    linear-gradient(var(--pink), var(--pink)) 0 0 / 100% 12px no-repeat;
}
.tier.bottom {
  width: 290px; max-width: 100%; height: 90px;
  background:
    radial-gradient(circle, var(--rose) 2px, transparent 3px) 0 0 / 34px 26px,
    radial-gradient(circle, var(--sage) 2px, transparent 3px) 17px 13px / 34px 26px,
    radial-gradient(circle, var(--mustard) 2px, transparent 3px) 8px 20px / 34px 26px,
    #f7dcc0;
}
.tier.bottom::before {
  content: ''; position: absolute; top: 0; left: 0; right: 0; height: 24px; border-radius: 10px 10px 0 0;
  background:
    radial-gradient(circle at 11px 12px, #fff8ee 11px, transparent 12px) 0 0 / 22px 24px repeat-x,
    linear-gradient(#fff8ee, #fff8ee) 0 0 / 100% 12px no-repeat;
}
.plate { width: 330px; max-width: 110%; height: 16px; margin: -2px auto 0; background: #fff; border-radius: 50%; box-shadow: 0 4px 8px rgba(0, 0, 0, .12); }
.cake-msg { min-height: 1.5em; font-size: 1.25rem; }
.party-text { color: var(--rose); animation: fadeIn .8s ease both; }
@media (max-width: 360px) { .cake-wrap { transform: scale(.88); transform-origin: top center; } }
```

- [ ] **Step 5: Verify**

```bash
shot cake "?screen=cake"
```

Expected: 24 striped candles in two rows of 12 with glowing flames above a two-tier pink/cream cake on a plate, the "Make a wish & blow 🌬️" button below. Manually in a browser (`?screen=cake`): tapping candles puts them out with a smoke puff and updates "N candles to go…"; the last one fires confetti and reveals "Happy Birthday Samantha! 🎉" + "Next page →". With a mic (localhost counts as secure): tap the blow button, allow mic, blow — 3–5 candles go out per sustained blow. Deny the mic → "No mic? No problem…" and taps still work.

- [ ] **Step 6: Commit**

```bash
git add birthday/js/confetti.js birthday/js/cake.js birthday/index.html birthday/css/scrapbook.css
git commit -m "birthday: cake with mic blow detection, tap fallback, confetti

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Memory lane polaroids

**Files:**
- Create: `birthday/js/memories.js`
- Modify: `birthday/index.html`, `birthday/css/scrapbook.css`

**Interfaces:**
- Consumes: `App.register`, `CONTENT.memories[] = {photo, caption, date, back}`, `.tape` classes.

- [ ] **Step 1: Create `birthday/js/memories.js`**

```js
App.register('memories', function (el) {
  'use strict';
  var C = window.CONTENT;
  var reel = el.querySelector('.reel');
  var tapes = ['pink', 'sage', 'mustard'];

  C.memories.forEach(function (m, i) {
    var card = document.createElement('figure');
    card.className = 'polaroid';
    card.style.setProperty('--tilt', (Math.random() * 8 - 4).toFixed(1) + 'deg');
    card.innerHTML =
      '<span class="tape ' + tapes[i % tapes.length] + '"></span>' +
      '<div class="flip">' +
        '<div class="front"><img alt="" loading="lazy"><figcaption></figcaption><small class="date"></small></div>' +
        '<div class="back"><p></p><small>tap to flip back</small></div>' +
      '</div>';
    var img = card.querySelector('img');
    img.onerror = function () { console.warn('Missing photo: ' + m.photo); card.remove(); };
    img.alt = m.caption || 'A memory of us';
    img.src = m.photo;
    card.querySelector('figcaption').textContent = m.caption || '';
    var date = card.querySelector('.date');
    if (m.date) date.textContent = m.date; else date.remove();
    card.querySelector('.back p').textContent = m.back || '❤️';
    card.addEventListener('click', function () { card.classList.toggle('flipped'); });
    reel.appendChild(card);
  });
});
```

- [ ] **Step 2: Add script tag** — replace `  <!-- screen scripts -->` with:

```html
  <script src="js/memories.js"></script>
  <!-- screen scripts -->
```

- [ ] **Step 3: Append memories CSS**

```css
/* ---------- Memories ---------- */
.reel {
  display: flex; gap: 24px; overflow-x: auto; scroll-snap-type: x mandatory;
  padding: 30px 12% 30px; margin: 0 -20px; scrollbar-width: none; -webkit-overflow-scrolling: touch;
}
.reel::-webkit-scrollbar { display: none; }
.polaroid {
  position: relative; flex: 0 0 76%; max-width: 340px; margin: 0; cursor: pointer;
  scroll-snap-align: center; transform: rotate(var(--tilt, 0deg)); perspective: 1000px;
}
.polaroid .tape { left: 50%; margin-left: -48px; }
.flip { position: relative; transition: transform .7s; transform-style: preserve-3d; }
.polaroid.flipped .flip { transform: rotateY(180deg); }
.front, .back {
  background: #fff; padding: 12px 12px 18px; box-shadow: 0 8px 20px rgba(74, 59, 47, .2);
  backface-visibility: hidden; -webkit-backface-visibility: hidden;
}
.front img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; background: #eee; }
.front figcaption { font-family: var(--hand); font-size: 1.6rem; margin-top: 8px; line-height: 1.1; }
.date { color: var(--muted); }
.back {
  position: absolute; inset: 0; transform: rotateY(180deg); padding: 22px;
  display: flex; flex-direction: column; justify-content: center; align-items: center;
  background: #fffdf3 repeating-linear-gradient(transparent 0 31px, #e6dccb 31px 32px);
}
.back p { font-family: var(--hand); font-size: 1.5rem; line-height: 1.2; margin: 0 0 10px; }
.back small { color: var(--muted); }
```

- [ ] **Step 4: Verify**

```bash
shot memories "?screen=memories"
```

Expected: first polaroid centered with tape, a tilted photo, a handwritten caption; edge of the next polaroid peeking in on the right. Manually: swiping snaps card-to-card; tapping flips to the lined back with the note; temporarily breaking one `photo` path in content.js removes that card and logs `Missing photo:` (revert after).

- [ ] **Step 5: Commit**

```bash
git add birthday/js/memories.js birthday/index.html birthday/css/scrapbook.css
git commit -m "birthday: polaroid memory lane with flip notes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Envelope + letter

**Files:**
- Create: `birthday/js/letter.js`
- Modify: `birthday/index.html`, `birthday/css/scrapbook.css`

**Interfaces:**
- Consumes: `App.register`, `CONTENT.letter = {greeting, paragraphs[], closing, signature}`.

- [ ] **Step 1: Create `birthday/js/letter.js`**

```js
App.register('letter', function (el) {
  'use strict';
  var C = window.CONTENT;
  var env = el.querySelector('.envelope');
  var hint = el.querySelector('.env-hint');
  var letter = el.querySelector('.letter');
  var next = el.querySelector('.next');

  letter.querySelector('.greeting').textContent = C.letter.greeting || 'My Love,';
  var paras = letter.querySelector('.paras');
  C.letter.paragraphs.forEach(function (t) {
    var p = document.createElement('p');
    p.textContent = t;
    paras.appendChild(p);
  });
  letter.querySelector('.closing').textContent = C.letter.closing || '';
  letter.querySelector('.signature').textContent = C.letter.signature || '';

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
    });
  }, { threshold: 0.15 }) : null;

  env.addEventListener('click', function () {
    if (env.classList.contains('open')) return;
    env.classList.add('open');
    hint.hidden = true;
    setTimeout(function () {
      env.hidden = true;
      letter.hidden = false;
      next.hidden = false;
      letter.querySelectorAll('.greeting, .paras p, .closing, .signature').forEach(function (n) {
        n.classList.add('reveal');
        if (io) io.observe(n); else n.classList.add('visible');
      });
    }, 1000);
  });
});
```

- [ ] **Step 2: Add script tag** — replace `  <!-- screen scripts -->` with:

```html
  <script src="js/letter.js"></script>
  <!-- screen scripts -->
```

- [ ] **Step 3: Append letter CSS**

```css
/* ---------- Letter ---------- */
.envelope {
  position: relative; display: block; width: 260px; height: 170px; margin: 70px auto 10px;
  padding: 0; border: none; background: none; cursor: pointer; perspective: 600px;
}
.envelope:not(.open) { animation: wiggle 2.4s ease-in-out infinite; }
@keyframes wiggle { 0%, 85%, 100% { transform: rotate(0); } 90% { transform: rotate(-3deg); } 95% { transform: rotate(3deg); } }
.env-body { position: absolute; inset: 0; background: #ecd3ad; border-radius: 4px; box-shadow: 0 10px 24px rgba(74, 59, 47, .25); }
.env-body::before { content: ''; position: absolute; inset: 0; background: #e3c597; clip-path: polygon(0 100%, 50% 45%, 100% 100%); }
.env-flap {
  position: absolute; left: 0; right: 0; top: 0; height: 60%; z-index: 2;
  background: #dcb985; clip-path: polygon(0 0, 100% 0, 50% 100%);
  transform-origin: top; transition: transform .6s ease;
}
.env-heart {
  position: absolute; left: 50%; top: 55%; z-index: 3; transform: translate(-50%, -50%);
  color: var(--rose); font-size: 2rem; transition: opacity .3s;
}
.envelope.open .env-flap { transform: rotateX(180deg); z-index: 0; }
.envelope.open .env-heart { opacity: 0; }
.envelope.open { animation: envOut .45s .55s ease forwards; }
@keyframes envOut { to { transform: translateY(30px) scale(.9); opacity: 0; } }

.letter {
  text-align: left; margin: 10px auto 0; padding: 26px 20px 30px 52px;
  box-shadow: 0 8px 22px rgba(74, 59, 47, .18); animation: slideUp .7s ease both;
}
.lined {
  background:
    linear-gradient(90deg, transparent 38px, #f2b8b8 38px 40px, transparent 40px),
    repeating-linear-gradient(transparent 0 35px, #dfe7f2 35px 36px),
    #fffdf6;
}
.lined p { line-height: 36px; margin: 0 0 36px; }
.letter .greeting { margin: 0 0 18px; }
.signature { font-family: var(--sig); font-size: 1.5rem; color: var(--rose); text-align: right; }
@keyframes slideUp { from { transform: translateY(60px); opacity: 0; } to { transform: none; opacity: 1; } }
.reveal { opacity: 0; transform: translateY(14px); transition: opacity .8s ease, transform .8s ease; }
.reveal.visible { opacity: 1; transform: none; }
```

- [ ] **Step 4: Verify**

```bash
shot letter "?screen=letter"
```

Expected: a kraft envelope with a red heart and "Tap to open 💌". Manually: tapping flips the flap open, envelope drops away, lined letter slides up; paragraphs fade in while scrolling; "Turtle" in Homemade Apple, right-aligned; "Next page →" visible at the end.

- [ ] **Step 5: Commit**

```bash
git add birthday/js/letter.js birthday/index.html birthday/css/scrapbook.css
git commit -m "birthday: envelope and scroll-reveal letter

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Scratch-card gifts

**Files:**
- Create: `birthday/js/scratch.js`
- Modify: `birthday/index.html`, `birthday/css/scrapbook.css`

**Interfaces:**
- Consumes: `App.register`, `BdayLogic.clearedFraction`, `Confetti.burst`, `CONTENT.gifts[] = {title, body, link?, linkText?, photo?, final?}`.

- [ ] **Step 1: Create `birthday/js/scratch.js`**

```js
App.register('gifts', function (el) {
  'use strict';
  var C = window.CONTENT, L = window.BdayLogic;
  var wrap = el.querySelector('.coupons');
  var next = el.querySelector('.next');
  var REVEAL_AT = 0.55, BRUSH = 22;
  var tapes = ['pink', 'sage', 'mustard'];
  var cards = [];

  C.gifts.forEach(function (g, i) {
    var card = document.createElement('div');
    card.className = 'coupon' + (g.final ? ' final locked' : '');
    card.innerHTML =
      '<span class="tape ' + tapes[i % tapes.length] + '"></span>' +
      '<div class="coupon-inner"><p class="coupon-kicker"></p><h2></h2><p class="coupon-body"></p></div>' +
      '<canvas class="scratch" aria-label="Scratch to reveal"></canvas>' +
      (g.final ? '<div class="lock">Scratch the others first 👀</div>' : '');
    card.querySelector('.coupon-kicker').textContent = g.final ? 'The big one' : 'Coupon #' + (i + 1);
    card.querySelector('h2').textContent = g.title;
    card.querySelector('.coupon-body').textContent = g.body;
    var inner = card.querySelector('.coupon-inner');
    if (g.photo) {
      var im = document.createElement('img');
      im.className = 'coupon-photo'; im.alt = ''; im.src = g.photo;
      im.onerror = function () { im.remove(); };
      inner.appendChild(im);
    }
    if (g.link) {
      var a = document.createElement('a');
      a.className = 'coupon-link'; a.href = g.link; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = g.linkText || 'Watch 🎬';
      inner.appendChild(a);
    }
    wrap.appendChild(card);
    cards.push({ el: card, gift: g, revealed: false });
  });

  function reveal(c) {
    c.revealed = true;
    c.el.classList.add('revealed');
    var r = c.el.getBoundingClientRect();
    window.Confetti.burst({ count: c.gift.final ? 260 : 70, x: r.left + r.width / 2, y: r.top + r.height / 2 });
    var others = cards.filter(function (x) { return !x.gift.final; });
    if (others.every(function (x) { return x.revealed; })) {
      cards.forEach(function (x) { x.el.classList.remove('locked'); });
    }
    if (cards.every(function (x) { return x.revealed; })) next.hidden = false;
  }

  function setupCanvas(c) {
    var cv = c.el.querySelector('canvas'), ctx = cv.getContext('2d');
    var rect = c.el.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(1, Math.round(rect.width * dpr));
    cv.height = Math.max(1, Math.round(rect.height * dpr));

    var g = ctx.createLinearGradient(0, 0, cv.width, cv.height);
    g.addColorStop(0, '#d9c3a5'); g.addColorStop(0.5, '#efe0c8'); g.addColorStop(1, '#cdb390');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (var i = 0; i < 160; i++) ctx.fillRect(Math.random() * cv.width, Math.random() * cv.height, 2 * dpr, 2 * dpr);
    ctx.fillStyle = '#7a5f45';
    ctx.font = (30 * dpr) + 'px Caveat, cursive';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(c.gift.final ? '✨ Save me for last ✨' : 'Scratch me ✨', cv.width / 2, cv.height / 2);

    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = BRUSH * 2 * dpr;
    var last = null, drawing = false, moves = 0;

    function pt(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
    }
    function check() {
      if (c.revealed) return;
      var data = ctx.getImageData(0, 0, cv.width, cv.height).data;
      if (L.clearedFraction(data, 8) >= REVEAL_AT) reveal(c);
    }
    cv.addEventListener('pointerdown', function (e) {
      if (c.el.classList.contains('locked') || c.revealed) return;
      drawing = true;
      cv.setPointerCapture(e.pointerId);
      last = pt(e);
      ctx.beginPath(); ctx.arc(last.x, last.y, BRUSH * dpr, 0, Math.PI * 2); ctx.fill();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drawing) return;
      var p = pt(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
      if (++moves % 12 === 0) check();
    });
    function end() { if (!drawing) return; drawing = false; check(); }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  }

  var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  fontsReady.then(function () {
    requestAnimationFrame(function () { cards.forEach(setupCanvas); });
  });
});
```

- [ ] **Step 2: Add script tag** — replace `  <!-- screen scripts -->` with:

```html
  <script src="js/scratch.js"></script>
  <!-- screen scripts -->
```

- [ ] **Step 3: Append gifts CSS**

```css
/* ---------- Gifts ---------- */
.coupons { display: flex; flex-direction: column; gap: 34px; margin-top: 30px; }
.coupon {
  position: relative; min-height: 180px; background: #fff; border: 2px dashed #d8c4a6; border-radius: 10px;
  box-shadow: 0 8px 18px rgba(74, 59, 47, .15);
}
.coupon:nth-child(odd) { transform: rotate(-1deg); }
.coupon:nth-child(even) { transform: rotate(1deg); }
.coupon .tape { left: 18px; }
.coupon.final { min-height: 240px; border-color: var(--rose); background: #fff6f6; }
.coupon-inner { padding: 22px 20px; }
.coupon-kicker { margin: 0; text-transform: uppercase; letter-spacing: .12em; font-size: .85rem; color: var(--muted); }
.coupon-body { margin: 0; }
.coupon-photo { display: block; max-width: 100%; margin: 12px auto 0; border-radius: 6px; }
.coupon-link { display: inline-block; margin-top: 10px; font-family: var(--hand); font-size: 1.5rem; color: var(--rose); }
.scratch {
  position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 8px;
  touch-action: none; cursor: grab; transition: opacity .6s;
}
.coupon.revealed .scratch { opacity: 0; pointer-events: none; }
.coupon.locked .scratch { filter: grayscale(.6) brightness(.95); cursor: not-allowed; }
.lock {
  position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); white-space: nowrap; pointer-events: none;
  background: var(--ink); color: #fff; padding: 4px 14px; border-radius: 999px; font-size: 1rem;
}
.coupon:not(.locked) .lock { display: none; }
```

- [ ] **Step 4: Verify**

```bash
shot gifts "?screen=gifts"
```

Expected: three taped, dashed-border coupons with kraft "Scratch me ✨" foil; the third (taller, rose border) is greyed with the "Scratch the others first 👀" pill. Manually: scratching reveals text under the finger; at ~55% the foil fades + small confetti; final card unlocks only after #1 and #2; scratching it gives a big confetti burst and shows "One more thing →". Page doesn't scroll while scratching on touch.

- [ ] **Step 5: Commit**

```bash
git add birthday/js/scratch.js birthday/index.html birthday/css/scrapbook.css
git commit -m "birthday: scratch-card coupons with locked finale card

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Finale — blooming bouquet, hearts, confetti

**Files:**
- Create: `birthday/js/finale.js`
- Modify: `birthday/index.html` (replace `<div class="bouquet-slot"></div>`, add script), `birthday/css/scrapbook.css`

**Interfaces:**
- Consumes: `App.register`, `screen:show` event, `Confetti.burst`.

- [ ] **Step 1: Replace `<div class="bouquet-slot"></div>` in `birthday/index.html` with:**

```html
      <svg class="bouquet" viewBox="0 0 300 350" role="img" aria-label="A bouquet of flowers for you">
        <g fill="none" stroke="#6b8f5e" stroke-width="3" stroke-linecap="round">
          <path class="stem" style="--d:0s" d="M150 300 C150 240 150 180 150 112"/>
          <path class="stem" style="--d:.15s" d="M146 300 C130 240 105 190 90 142"/>
          <path class="stem" style="--d:.3s" d="M154 300 C170 240 195 190 212 142"/>
          <path class="stem" style="--d:.45s" d="M148 300 C140 230 120 140 112 82"/>
          <path class="stem" style="--d:.6s" d="M152 300 C160 230 180 140 190 82"/>
        </g>
        <g fill="#9cbf8a" stroke="#5b4636" stroke-width="1.2">
          <g transform="rotate(-30 126 212)"><ellipse class="leaf" style="--d:.9s" cx="126" cy="212" rx="15" ry="6"/></g>
          <g transform="rotate(30 174 208)"><ellipse class="leaf" style="--d:1s" cx="174" cy="208" rx="15" ry="6"/></g>
          <g transform="rotate(-70 148 186)"><ellipse class="leaf" style="--d:1.1s" cx="148" cy="186" rx="12" ry="5"/></g>
        </g>
        <g stroke="#5b4636" stroke-width="1.5">
          <g transform="translate(112 82)"><g class="flower" style="--d:1.2s" fill="#c9b6e4">
            <ellipse rx="10" ry="16" cy="-13"/><ellipse rx="10" ry="16" cy="-13" transform="rotate(72)"/><ellipse rx="10" ry="16" cy="-13" transform="rotate(144)"/><ellipse rx="10" ry="16" cy="-13" transform="rotate(216)"/><ellipse rx="10" ry="16" cy="-13" transform="rotate(288)"/>
            <circle r="7" fill="#e8c26a"/></g></g>
          <g transform="translate(190 82)"><g class="flower" style="--d:1.4s" fill="#f7c59f">
            <ellipse rx="10" ry="16" cy="-13"/><ellipse rx="10" ry="16" cy="-13" transform="rotate(72)"/><ellipse rx="10" ry="16" cy="-13" transform="rotate(144)"/><ellipse rx="10" ry="16" cy="-13" transform="rotate(216)"/><ellipse rx="10" ry="16" cy="-13" transform="rotate(288)"/>
            <circle r="7" fill="#e07a7a"/></g></g>
          <g transform="translate(90 142)"><g class="flower" style="--d:1.6s" fill="#f6d365">
            <ellipse rx="9" ry="15" cy="-12"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(60)"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(120)"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(180)"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(240)"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(300)"/>
            <circle r="6" fill="#8a6a4f"/></g></g>
          <g transform="translate(212 142)"><g class="flower" style="--d:1.8s" fill="#e07a7a">
            <ellipse rx="9" ry="15" cy="-12"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(60)"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(120)"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(180)"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(240)"/><ellipse rx="9" ry="15" cy="-12" transform="rotate(300)"/>
            <circle r="6" fill="#f6d365"/></g></g>
          <g transform="translate(150 112)"><g class="flower" style="--d:2s" fill="#f4a7b9">
            <ellipse rx="12" ry="19" cy="-15"/><ellipse rx="12" ry="19" cy="-15" transform="rotate(72)"/><ellipse rx="12" ry="19" cy="-15" transform="rotate(144)"/><ellipse rx="12" ry="19" cy="-15" transform="rotate(216)"/><ellipse rx="12" ry="19" cy="-15" transform="rotate(288)"/>
            <circle r="9" fill="#e8c26a"/></g></g>
        </g>
        <g class="wrap">
          <path d="M95 215 L205 215 L162 340 L138 340 Z" fill="#e9cfa9" stroke="#5b4636" stroke-width="2" stroke-linejoin="round"/>
          <path d="M95 215 L150 250 L205 215" fill="none" stroke="#5b4636" stroke-width="1.5" stroke-dasharray="4 4"/>
          <path d="M150 285 q-22 -14 -26 4 q10 10 26 -4 q22 -14 26 4 q-10 10 -26 -4" fill="#e07a7a" stroke="#5b4636" stroke-width="1.5"/>
        </g>
      </svg>
```

- [ ] **Step 2: Create `birthday/js/finale.js`**

```js
App.register('finale', function (el) {
  'use strict';
  var hearts = el.querySelector('.hearts');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var confettiTimer = null;

  function play() {
    el.classList.remove('bloom');
    void el.offsetWidth;            // restart CSS animations on every visit
    el.classList.add('bloom');
    hearts.innerHTML = '';
    if (confettiTimer) clearTimeout(confettiTimer);
    if (reduced) return;
    var glyphs = ['❤️', '💖', '💕', '🌸'];
    for (var i = 0; i < 16; i++) {
      var h = document.createElement('span');
      h.textContent = glyphs[i % glyphs.length];
      h.style.left = (Math.random() * 95) + 'vw';
      h.style.animationDuration = (5 + Math.random() * 4) + 's';
      h.style.animationDelay = (2 + Math.random() * 3) + 's';
      hearts.appendChild(h);
    }
    confettiTimer = setTimeout(function () { window.Confetti.burst({ count: 200 }); }, 2400);
  }

  el.addEventListener('screen:show', play);
});
```

- [ ] **Step 3: Add script tag** — replace `  <!-- screen scripts -->` with:

```html
  <script src="js/finale.js"></script>
  <!-- screen scripts -->
```

- [ ] **Step 4: Append finale CSS**

```css
/* ---------- Finale ---------- */
.bouquet { display: block; width: min(300px, 80vw); height: auto; margin: 10px auto 0; }
.bloom .stem { stroke-dasharray: 260; stroke-dashoffset: 260; animation: draw 1.2s ease var(--d, 0s) forwards; }
.bloom .leaf { opacity: 0; animation: fadeIn .5s ease var(--d, 0s) forwards; }
.bloom .flower {
  transform-box: fill-box; transform-origin: center; transform: scale(0) rotate(-90deg);
  animation: bloomIn .9s cubic-bezier(.34, 1.56, .64, 1) var(--d, 0s) forwards;
}
.bloom .wrap { animation: fadeIn .6s ease both; }
.bloom .finale-text, .bloom [data-go] { opacity: 0; animation: fadeIn 1s ease 2.6s forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
@keyframes bloomIn { to { transform: scale(1) rotate(0); } }
.finale-text { font-size: 2.8rem; color: var(--rose); }
.hearts span { position: fixed; bottom: -40px; font-size: 1.6rem; pointer-events: none; z-index: 90; animation: floatUp linear forwards; }
@keyframes floatUp { to { transform: translateY(-115vh) rotate(25deg); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .bloom .stem, .bloom .leaf, .bloom .flower, .bloom .finale-text, .bloom [data-go] {
    animation: none; opacity: 1; stroke-dashoffset: 0; transform: none;
  }
  .hearts { display: none; }
}
```

- [ ] **Step 5: Verify**

```bash
shot finale "?screen=finale"
```

Expected (virtual time 5s, animation finished): five sketched flowers (lavender, peach, yellow, red, big pink center) on green stems with leaves, in a kraft paper cone with a red bow; "I love you, Samantha ❤️" and "Read it all again" below. Manually: stems draw in, flowers pop open one by one, hearts float up, confetti at ~2.4s; "Read it all again" opens the hub; hub "💐 Flowers" replays the animation.

- [ ] **Step 6: Commit**

```bash
git add birthday/js/finale.js birthday/index.html birthday/css/scrapbook.css
git commit -m "birthday: blooming bouquet finale with hearts and confetti

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: End-to-end walkthrough, desktop check, deploy

**Files:** none new (fixes only, if verification finds problems).

- [ ] **Step 1: Run unit tests**

Run: `node --test tests/birthday/logic.test.js` — Expected: all pass.

- [ ] **Step 2: Desktop screenshots**

```bash
for s in hub cake memories letter gifts finale; do shot "desk-$s" "?screen=$s" 1280,800; done
```

Expected: each page centered at ≤720px wide on the dotted paper background; nothing overflows.

- [ ] **Step 3: Full journey in a real browser (manual, by Erik or the executor)**

At `http://localhost:8765/birthday/?reset&now=2026-12-04T23:59:55-05:00`: countdown → question → "milo" → cake (tap all candles) → memories → letter → gifts (scratch all three) → finale → "Read it all again" → hub. Reload `http://localhost:8765/birthday/` (no flags): lands on hub; "Next page" buttons read "← Back to our scrapbook" and return to hub. Then `?reset` returns to the gate.

- [ ] **Step 4: Push (ASK ERIK FIRST — this publishes the site)**

```bash
git push origin main
```

Then verify `https://erik-stief.github.io/valentines.github.io/birthday/?screen=hub` loads (Pages takes ~1–2 min). Remind Erik: open the real link on the device he'll hand her **once with `?reset`**, then give her the plain link.
