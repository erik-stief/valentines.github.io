App.register('gifts', function (el) {
  'use strict';
  var C = window.CONTENT, L = window.BdayLogic;
  var wrap = el.querySelector('.coupons');
  var next = el.querySelector('.next');
  var REVEAL_AT = 0.55, BRUSH = 22;
  var tapes = ['pink', 'sage', 'mustard'];
  var cards = [];

  C.gifts.forEach(function (g, i) {
    var card = document.createElement('div');
    card.className = 'coupon' + (g.final ? ' final locked' : '');
    card.innerHTML =
      '<span class="tape ' + tapes[i % tapes.length] + '"></span>' +
      '<div class="coupon-inner"><p class="coupon-kicker"></p><h2></h2><p class="coupon-body"></p></div>' +
      '<canvas class="scratch" aria-label="Scratch to reveal"></canvas>' +
      (g.final ? '<div class="lock">Scratch the others first 👀</div>' : '');
    card.querySelector('.coupon-kicker').textContent = g.final ? 'The big one' : 'Coupon #' + (i + 1);
    card.querySelector('h2').textContent = g.title;
    card.querySelector('.coupon-body').textContent = g.body;
    var inner = card.querySelector('.coupon-inner');
    if (g.photo) {
      var im = document.createElement('img');
      im.className = 'coupon-photo'; im.alt = ''; im.src = g.photo;
      im.onerror = function () { im.remove(); };
      inner.appendChild(im);
    }
    if (g.link) {
      var a = document.createElement('a');
      a.className = 'coupon-link'; a.href = g.link; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = g.linkText || 'Watch 🎬';
      inner.appendChild(a);
    }
    wrap.appendChild(card);
    cards.push({ el: card, gift: g, revealed: false });
  });

  function reveal(c) {
    c.revealed = true;
    c.el.classList.add('revealed');
    var r = c.el.getBoundingClientRect();
    window.Confetti.burst({ count: c.gift.final ? 260 : 70, x: r.left + r.width / 2, y: r.top + r.height / 2 });
    var others = cards.filter(function (x) { return !x.gift.final; });
    if (others.every(function (x) { return x.revealed; })) {
      cards.forEach(function (x) { x.el.classList.remove('locked'); });
    }
    if (cards.every(function (x) { return x.revealed; })) next.hidden = false;
  }

  function setupCanvas(c) {
    var cv = c.el.querySelector('canvas'), ctx = cv.getContext('2d');
    var rect = c.el.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(1, Math.round(rect.width * dpr));
    cv.height = Math.max(1, Math.round(rect.height * dpr));

    var g = ctx.createLinearGradient(0, 0, cv.width, cv.height);
    g.addColorStop(0, '#d9c3a5'); g.addColorStop(0.5, '#efe0c8'); g.addColorStop(1, '#cdb390');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    for (var i = 0; i < 160; i++) ctx.fillRect(Math.random() * cv.width, Math.random() * cv.height, 2 * dpr, 2 * dpr);
    ctx.fillStyle = '#7a5f45';
    ctx.font = (30 * dpr) + 'px Caveat, cursive';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(c.gift.final ? '✨ Save me for last ✨' : 'Scratch me ✨', cv.width / 2, cv.height / 2);

    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = BRUSH * 2 * dpr;
    var last = null, drawing = false, moves = 0;

    function pt(e) {
      var r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height };
    }
    function check() {
      if (c.revealed) return;
      var data = ctx.getImageData(0, 0, cv.width, cv.height).data;
      if (L.clearedFraction(data, 8) >= REVEAL_AT) reveal(c);
    }
    cv.addEventListener('pointerdown', function (e) {
      if (c.el.classList.contains('locked') || c.revealed) return;
      last = pt(e);
      drawing = true;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* capture is a nicety, not required */ }
      ctx.beginPath(); ctx.arc(last.x, last.y, BRUSH * dpr, 0, Math.PI * 2); ctx.fill();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drawing) return;
      var p = pt(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p;
      if (++moves % 12 === 0) check();
    });
    function end() { if (!drawing) return; drawing = false; check(); }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  }

  var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  fontsReady.then(function () {
    requestAnimationFrame(function () { cards.forEach(setupCanvas); });
  });
});
