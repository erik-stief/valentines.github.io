# Samantha's Birthday Site — Design Spec

**Date:** 2026-12-04
**Unlock:** 2026-12-05 00:00 America/New_York (shown in person; her actual birthday is Dec 7 — she turns 24)
**URL:** `https://erik-stief.github.io/valentines.github.io/birthday/`
**Stack:** Plain HTML/CSS/JS, no build step, GitHub Pages from `main`. Existing Valentine's site untouched.

## Goal

A playful, cozy-scrapbook birthday experience for Samantha: a guided journey the first time through, then a hub for revisiting. All personal content lives in one file (`content.js`) so it can be filled in without touching code.

## File layout

```
birthday/
  index.html        all screens as <section data-screen="...">, one visible at a time
  content.js        window.CONTENT = {...} — every personal string/photo/date
  css/scrapbook.css
  js/app.js         screen router, progress in localStorage, hub, URL test flags, music toggle
  js/gate.js        countdown + secret question
  js/cake.js        mic blow detection, tap fallback, confetti trigger
  js/confetti.js    tiny canvas confetti (no CDN dependency)
  js/memories.js    polaroid gallery with flip-to-back notes
  js/letter.js      envelope open + scroll-reveal paragraphs
  js/scratch.js     canvas scratch cards + final-card lock
  photos/           her photos
  music/            optional song
```

## content.js shape

```js
window.CONTENT = {
  name: "Samantha",
  age: 24,
  unlockAt: "2026-12-05T00:00:00-05:00",
  secret: { question: "...", answers: ["...", "..."], wrong: ["Nice try, imposter 🕵️", ...] },
  memories: [{ photo: "photos/x.jpg", caption: "...", date: "...", back: "..." }],
  letter: { greeting: "My Love,", paragraphs: ["..."], closing: "...", signature: "Turtle" },
  gifts: [
    { title: "We're planning a trip ✈️", body: "...", link: null },
    { title: "Elite Boyfriend: Holiday Edition™", body: "...perks...", link: "<tiktok url or null>" },
    { title: "...", body: "Your electric blanket!", photo: null, final: true }
  ],
  music: null   // or "music/song.mp3"
};
```

## Flow

`gate → cake → memories → letter → gifts → finale`. On reaching finale, `localStorage["bday-done"]="1"`; subsequent visits land on the **hub** (scrapbook tabs linking to cake / memories / letter / gifts). Progress through the journey is also stored so a refresh resumes at the current screen.

**Test flags (query string):** `?skip` bypasses the gate; `?reset` clears localStorage; `?now=<ISO>` fakes the current time for the countdown; `?screen=<name>` jumps straight to a screen (for headless screenshots). Run `?reset` on her device before handing it over.

## Look — cozy scrapbook

- Kraft/cream paper background via CSS gradients + subtle noise (no image assets).
- Google Fonts: Caveat (headings), Patrick Hand (body), Homemade Apple (signature).
- Polaroids with random tilt (−4°…4°), pastel washi tape (pink, sage, mustard), inline SVG doodle hearts/stars.
- Screen transitions: page-flip-ish (rotateY + fade, ~600ms). Respect `prefers-reduced-motion` (fade only).
- Mobile-first (≈390px wide), works on desktop (content max-width ~720px).

## Sections

1. **Gate.** Notebook page with live countdown (days/hours/min/sec) to `unlockAt`. At zero it flips to a sticky note with the secret question. Answer normalization: lowercase, trim, collapse whitespace, strip accents/punctuation; match any of `answers`. Wrong answers cycle through `wrong` messages with a little shake.
2. **Cake.** Illustrated CSS/SVG cake with `age` candles (24, arranged in two rows), flickering flames. "Make a wish & blow 🌬️" requests the mic: Web Audio `AnalyserNode`, RMS over threshold for ≥300ms extinguishes 3–5 random lit candles (repeatable). Mic denied/unavailable → message "Tap the candles instead!"; tapping a candle always works regardless. All out → confetti, "Happy Birthday Samantha! 🎉", Next button.
3. **Memories.** Horizontal scroll-snap row of polaroids (one per view on mobile). Tap to flip and show `back` text. Missing photo → card hidden (onerror).
4. **Letter.** Envelope; tap to open, letter slides up onto lined paper. Paragraphs fade in via IntersectionObserver. Signature in Homemade Apple.
5. **Gifts.** Coupon-styled cards with a canvas scratch layer (pointer events, `destination-out` brush). A card counts as revealed at ≥55% cleared, then auto-clears. The `final` card is locked ("Scratch the others first 👀") until all non-final cards are revealed. Optional `link` renders as a button.
6. **Finale.** A hand-sketched SVG bouquet blooms in (stems draw via `stroke-dashoffset`, then petals scale/rotate open, staggered ~3s total), with floating hearts + a confetti burst; then "I love you, Samantha ❤️" in Caveat and a "Read it all again" button → hub. Reduced-motion: bouquet shown fully drawn, no confetti.

**Music:** if `music` is set, a 🔈 toggle in the corner, muted by default.

## Error handling

- Missing/invalid `CONTENT` fields → console error naming the field; page uses safe defaults where possible.
- Mic failures fall back to taps; scratch works on touch + mouse.
- No external JS dependencies (fonts only), so a CDN outage cannot break the flow.

## Testing

- Local static server; click through every screen at 390×844 and 1280×800.
- `?now=2026-12-04T23:59:50-05:00` to verify the countdown→question flip.
- Verify `?skip`, `?reset`, hub-on-return, final-card lock, tap-candle fallback.
- After push, verify the live GitHub Pages URL loads on a phone.

## Out of scope

Backend, analytics, multiple users, editing UI, TikTok embed (link only).
