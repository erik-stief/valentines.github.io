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

  // open.spotify.com share link -> { kind, src } for an embed iframe, or null if it isn't one.
  function spotifyEmbed(url) {
    var u;
    try { u = new URL(url); } catch (e) { return null; }
    if (u.protocol !== 'https:' || u.hostname !== 'open.spotify.com') return null;
    var m = u.pathname.match(/^\/(?:intl-[a-z-]+\/)?(track|playlist|album|episode)\/([A-Za-z0-9]+)\/?$/);
    if (!m) return null;
    return { kind: m[1], src: 'https://open.spotify.com/embed/' + m[1] + '/' + m[2] + '?utm_source=generator' };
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
    spotifyEmbed: spotifyEmbed,
    validateContent: validateContent
  };
});
