// "Our songs": one playlist made of our own song file + Spotify tracks.
// Starts when she gets past the secret question (her tap allows sound), plays the songs one after
// another, and has prev / play-pause / next / shuffle controls in the 🎶 panel. Music keeps playing
// across pages because this lives outside the screens.
// Spotify tracks are driven with Spotify's Embed iFrame API: one player, songs loaded into it in turn.
(function () {
  'use strict';
  var C = window.CONTENT, L = window.BdayLogic;
  var btn = document.getElementById('music-toggle');
  var panel = document.getElementById('music-panel');
  var root = panel.querySelector('.songs');
  if (!C) return;

  // ---- the playlist ----
  var songs = [];
  if (C.music) songs.push({ type: 'file', title: C.musicTitle || 'Our song', src: C.music });
  (C.spotify || []).forEach(function (entry) {
    var url = typeof entry === 'string' ? entry : entry.url;
    var e = L.spotifyEmbed(url);
    if (!e) { console.error('[content.js] not a Spotify link: ' + url); return; }
    songs.push({ type: 'spotify', title: (entry && entry.title) || 'Spotify song', uri: e.uri });
  });
  if (!songs.length) return;
  btn.hidden = false;

  var order = songs.map(function (_, i) { return i; });
  var pos = 0;                 // index into `order`
  var shuffled = false;
  var started = false;
  var playing = false;
  var token = 0;               // bumps on every song change, so stale Spotify events are ignored

  // ---- panel UI ----
  root.innerHTML =
    '<div class="now"><span class="now-label">Now playing</span><span class="now-title"></span></div>' +
    '<div class="controls">' +
      '<button type="button" data-act="prev" aria-label="Previous song">⏮</button>' +
      '<button type="button" data-act="toggle" class="big" aria-label="Play">▶</button>' +
      '<button type="button" data-act="next" aria-label="Next song">⏭</button>' +
      '<button type="button" data-act="shuffle" aria-label="Shuffle" aria-pressed="false">🔀</button>' +
    '</div>' +
    '<div class="spotify-slot"></div>' +
    '<ol class="queue"></ol>';
  var nowTitle = root.querySelector('.now-title');
  var toggleBtn = root.querySelector('[data-act="toggle"]');
  var shuffleBtn = root.querySelector('[data-act="shuffle"]');
  var queueEl = root.querySelector('.queue');
  var slot = root.querySelector('.spotify-slot');

  function current() { return songs[order[pos]]; }

  function render() {
    nowTitle.textContent = current().title;
    toggleBtn.textContent = playing ? '⏸' : '▶';
    toggleBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    shuffleBtn.setAttribute('aria-pressed', String(shuffled));
    shuffleBtn.classList.toggle('on', shuffled);
    btn.classList.toggle('playing', playing);
    slot.classList.toggle('active', current().type === 'spotify');
    queueEl.innerHTML = '';
    order.forEach(function (songIndex, p) {
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.dataset.pos = p;
      b.textContent = songs[songIndex].title;
      if (p === pos) li.className = 'current';
      li.appendChild(b);
      queueEl.appendChild(li);
    });
  }

  // ---- our song file ----
  var audio = new Audio();
  audio.preload = 'none';
  audio.addEventListener('ended', function () { next(); });
  audio.addEventListener('play', function () { if (current().type === 'file') { playing = true; render(); } });
  audio.addEventListener('pause', function () { if (current().type === 'file') { playing = false; render(); } });

  // ---- Spotify player (created the first time a Spotify song comes up) ----
  var spotifyReady = null, controller = null, loadedUri = null, lastPos = 0;
  function ensureSpotify(firstUri) {
    if (spotifyReady) return spotifyReady;
    spotifyReady = new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(new Error('Spotify player did not load')); }, 15000);
      window.onSpotifyIframeApiReady = function (API) {
        var host = document.createElement('div');
        slot.appendChild(host);
        API.createController(host, { uri: firstUri, width: '100%', height: 80 }, function (c) {
          clearTimeout(timer);
          controller = c;
          loadedUri = firstUri;
          c.addListener('playback_update', onSpotifyUpdate);
          resolve(c);
        });
      };
      var s = document.createElement('script');
      s.src = 'https://open.spotify.com/embed/iframe-api/v1';
      s.async = true;
      s.onerror = function () { clearTimeout(timer); reject(new Error('Spotify script failed to load')); };
      document.head.appendChild(s);
    });
    spotifyReady.catch(function () { spotifyReady = null; });   // allow a retry later
    return spotifyReady;
  }

  function onSpotifyUpdate(e) {
    var d = e && e.data;
    if (!d || current().type !== 'spotify') return;
    if (!d.isPaused) audio.pause();                     // never two songs at once
    if (playing !== !d.isPaused) { playing = !d.isPaused; render(); }
    if (L.songEnded(d, lastPos)) { lastPos = 0; next(); return; }
    lastPos = d.position;
  }

  // ---- playback ----
  function stopAll() {
    audio.pause();
    if (controller) controller.pause();
  }

  function playAt(p) {
    pos = (p + order.length) % order.length;
    var my = ++token;
    var song = current();
    started = true;
    stopAll();
    lastPos = 0;
    render();
    if (song.type === 'file') {
      if (audio.src.indexOf(song.src) === -1) audio.src = song.src;
      audio.currentTime = 0;
      audio.play().catch(function (err) { console.warn('Song blocked/failed', err); playing = false; render(); });
      return;
    }
    ensureSpotify(song.uri).then(function (c) {
      if (my !== token) return;                          // she skipped ahead meanwhile
      if (loadedUri !== song.uri) { c.loadUri(song.uri); loadedUri = song.uri; }
      c.play();
    }).catch(function (err) {
      console.warn('Spotify unavailable, skipping', err);
      if (my === token && songs.some(function (s) { return s.type === 'file'; })) next();
    });
  }

  function next() { playAt(pos + 1); }
  function prev() {
    if (current().type === 'file' && audio.currentTime > 3) { audio.currentTime = 0; return; }
    playAt(pos - 1);
  }
  function toggle() {
    if (!started) { playAt(pos); return; }
    var song = current();
    if (song.type === 'file') {
      if (audio.paused) audio.play().catch(function () {}); else audio.pause();
    } else if (controller) {
      controller.togglePlay();
    } else {
      playAt(pos);
    }
  }
  function toggleShuffle() {
    var now = order[pos];
    shuffled = !shuffled;
    order = shuffled ? L.shuffleOrder(songs.length, now) : songs.map(function (_, i) { return i; });
    pos = order.indexOf(now);
    render();
  }

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.pos) { playAt(Number(b.dataset.pos)); return; }
    var act = b.dataset.act;
    if (act === 'prev') prev();
    else if (act === 'next') next();
    else if (act === 'toggle') toggle();
    else if (act === 'shuffle') toggleShuffle();
  });

  function setOpen(open) {
    panel.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  }
  btn.addEventListener('click', function () { setOpen(!panel.classList.contains('open')); });
  panel.querySelector('.close').addEventListener('click', function () { setOpen(false); });

  render();

  // Called from the gate when she answers correctly (inside her tap, so sound is allowed).
  window.Music = {
    start: function () { if (!started) playAt(0); },
    next: next, prev: prev, toggle: toggle, shuffle: toggleShuffle,
    _audio: audio   // for tests: lets them skip to the end of our song
  };
})();
