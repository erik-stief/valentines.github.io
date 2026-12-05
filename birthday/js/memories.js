App.register('memories', function (el) {
  'use strict';
  var C = window.CONTENT;
  var reel = el.querySelector('.reel');
  var tapes = ['pink', 'sage', 'mustard'];
  var videos = [];

  C.memories.forEach(function (m, i) {
    var card = document.createElement('figure');
    card.className = 'polaroid' + (m.video ? ' is-video' : '');
    card.style.setProperty('--tilt', (Math.random() * 8 - 4).toFixed(1) + 'deg');
    card.innerHTML =
      '<span class="tape ' + tapes[i % tapes.length] + '"></span>' +
      '<div class="flip">' +
        '<div class="front"><div class="media"></div><figcaption></figcaption><small class="date"></small></div>' +
        '<div class="back"><p></p><small>tap to flip back</small></div>' +
      '</div>';

    var media;
    if (m.video) {
      media = document.createElement('video');
      media.preload = 'metadata';
      media.loop = true;
      media.playsInline = true;
      media.setAttribute('playsinline', '');      // iOS: play in the card, not fullscreen
      media.src = m.video + '#t=0.1';             // shows the first frame as a poster on iOS
      var badge = document.createElement('span');
      badge.className = 'play-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = '▶';
      card.querySelector('.media').appendChild(badge);
      media.addEventListener('play', function () { card.classList.add('playing'); });
      media.addEventListener('pause', function () { card.classList.remove('playing'); });
      videos.push(media);
    } else {
      media = document.createElement('img');
      media.loading = 'lazy';
      media.alt = m.caption || 'A memory of us';
      media.src = m.photo;
    }
    media.onerror = function () { console.warn('Missing memory media: ' + (m.video || m.photo)); card.remove(); };
    card.querySelector('.media').insertBefore(media, card.querySelector('.media').firstChild);

    card.querySelector('figcaption').textContent = m.caption || '';
    var date = card.querySelector('.date');
    if (m.date) date.textContent = m.date; else date.remove();
    card.querySelector('.back p').textContent = m.back || '❤️';

    card.addEventListener('click', function () {
      if (m.video) {
        if (media.paused) {
          videos.forEach(function (v) { if (v !== media) v.pause(); });
          media.play().catch(function (err) { console.warn('Video failed to play', err); });
        } else {
          media.pause();
        }
        return;
      }
      card.classList.toggle('flipped');
    });
    reel.appendChild(card);
  });

  // Stop any playing video when she leaves this page.
  document.addEventListener('click', function (e) {
    if (e.target.closest('.next, [data-go]')) videos.forEach(function (v) { v.pause(); });
  });
});
