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
