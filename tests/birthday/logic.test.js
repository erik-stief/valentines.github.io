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
  // Every visit starts the journey from the top, whatever happened on earlier visits.
  assert.equal(L.startScreen({ done: false, current: 'memories' }, none), 'gate');
  assert.equal(L.startScreen({ done: false, current: 'bogus' }, none), 'gate');
  assert.equal(L.startScreen({ done: true, current: 'finale' }, none), 'gate');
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

test('spotifyEmbed converts share links to embed links and strips tracking', () => {
  assert.deepEqual(
    L.spotifyEmbed('https://open.spotify.com/track/1Tj2BTNIMWcxmlixm3P06c?si=8gMkxtytRwSgEOSEvGGoeQ&utm_source=sms'),
    { kind: 'track', id: '1Tj2BTNIMWcxmlixm3P06c', uri: 'spotify:track:1Tj2BTNIMWcxmlixm3P06c',
      src: 'https://open.spotify.com/embed/track/1Tj2BTNIMWcxmlixm3P06c?utm_source=generator' });
  assert.equal(L.spotifyEmbed('https://open.spotify.com/intl-fr/playlist/37i9dQZF1DXcBWIGoYBM5M?si=x').src,
    'https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M?utm_source=generator');
  assert.equal(L.spotifyEmbed('https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy').kind, 'album');
  assert.equal(L.spotifyEmbed('https://evil.example.com/track/1Tj2BTNIMWcxmlixm3P06c'), null);
  assert.equal(L.spotifyEmbed('not a url'), null);
  assert.equal(L.spotifyEmbed('https://open.spotify.com/user/someone'), null);
});

test('shuffleOrder keeps the current song first and returns every song once', () => {
  let seed = 1; const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let first = 0; first < 6; first++) {
    const o = L.shuffleOrder(6, first, rand);
    assert.equal(o[0], first);
    assert.deepEqual([...o].sort(), [0, 1, 2, 3, 4, 5]);
  }
  assert.deepEqual(L.shuffleOrder(1, 0), [0]);
  assert.deepEqual(L.shuffleOrder(0, 0), []);
});

test('shuffleOrder actually reorders with a varying random source', () => {
  let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const seen = new Set();
  for (let k = 0; k < 20; k++) seen.add(L.shuffleOrder(6, 0, rand).join(','));
  assert.ok(seen.size > 1);
});

test('songEnded detects the end of a Spotify track', () => {
  assert.equal(L.songEnded({ duration: 30000, position: 29500, isPaused: false }, 29000), true);
  assert.equal(L.songEnded({ duration: 30000, position: 0, isPaused: true }, 28500), true);
  assert.equal(L.songEnded({ duration: 30000, position: 12000, isPaused: true }, 11900), false);
  assert.equal(L.songEnded({ duration: 30000, position: 0, isPaused: true }, 0), false);
  assert.equal(L.songEnded({ duration: 0, position: 0, isPaused: true }, 0), false);
});
