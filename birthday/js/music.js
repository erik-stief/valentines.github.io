// "Our songs" panel: our own MP3 plus Spotify embeds. Lives outside the screens so music
// keeps playing while she moves between pages. Nothing loads from Spotify until she opens it.
(function () {
  'use strict';
  var C = window.CONTENT, L = window.BdayLogic;
  var btn = document.getElementById('music-toggle');
  var panel = document.getElementById('music-panel');
  var list = panel.querySelector('.songs');
  var links = (C && C.spotify) || [];
  if (!C || (!C.music && !links.length)) return;

  var audio = null, built = false;
  btn.hidden = false;

  function pauseOurSong() {
    if (audio && !audio.paused) audio.pause();
  }

  function buildOurSong() {
    if (!C.music) return;
    audio = new Audio(C.music);
    audio.loop = true;
    var row = document.createElement('button');
    row.type = 'button';
    row.className = 'our-song';
    row.innerHTML = '<span class="icon">▶</span><span class="title"></span><span class="sub">our song</span>';
    row.querySelector('.title').textContent = C.musicTitle || 'Our song';
    var icon = row.querySelector('.icon');
    audio.addEventListener('play', function () { icon.textContent = '⏸'; row.classList.add('playing'); btn.classList.add('playing'); });
    audio.addEventListener('pause', function () { icon.textContent = '▶'; row.classList.remove('playing'); btn.classList.remove('playing'); });
    row.addEventListener('click', function () {
      if (audio.paused) audio.play().catch(function (err) { console.error('Music failed to play', err); });
      else audio.pause();
    });
    list.appendChild(row);
  }

  function buildSpotify() {
    links.forEach(function (url) {
      var e = L.spotifyEmbed(url);
      if (!e) { console.error('[content.js] not a Spotify link: ' + url); return; }
      var f = document.createElement('iframe');
      f.className = 'spotify ' + e.kind;
      f.src = e.src;
      f.height = e.kind === 'track' || e.kind === 'episode' ? 80 : 352;
      f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      f.title = 'Spotify player';
      list.appendChild(f);
    });
  }

  function setOpen(open) {
    if (open && !built) { built = true; buildOurSong(); buildSpotify(); }
    panel.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  }

  btn.addEventListener('click', function () { setOpen(!panel.classList.contains('open')); });
  panel.querySelector('.close').addEventListener('click', function () { setOpen(false); });

  // Tapping a Spotify player moves focus into its iframe: stop our song so they don't overlap.
  window.addEventListener('blur', function () {
    setTimeout(function () {
      var a = document.activeElement;
      if (a && a.tagName === 'IFRAME' && panel.contains(a)) pauseOurSong();
    }, 0);
  });
})();
