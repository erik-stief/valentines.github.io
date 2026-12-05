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
