(function () {
  'use strict';
  var L = window.BdayLogic, C = window.CONTENT;
  var flags = L.parseFlags(location.search);
  L.validateContent(C).forEach(function (msg) { console.error('[content.js] ' + msg); });

  // Progress lives only for this visit: every load starts the journey from the top.
  // (Older versions saved progress; clear it so nobody is stuck on the hub.)
  try { localStorage.removeItem('bday-state'); } catch (e) {}
  var state = { done: false, current: null };
  function save() {}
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

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-name]').forEach(function (n) { n.textContent = C ? C.name : ''; });
    App.show(L.startScreen(state, flags));
  });
})();
