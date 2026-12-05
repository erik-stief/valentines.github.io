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

  function sectionEl(name) { return document.querySelector('section[data-screen="' + name + '"]'); }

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
      document.querySelectorAll("section[data-screen]").forEach(function (s) { s.classList.toggle('active', s === el); });
      document.body.dataset.current = name;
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
