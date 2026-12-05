App.register('cake', function (el) {
  'use strict';
  var C = window.CONTENT, L = window.BdayLogic;
  var holder = el.querySelector('.candles');
  var msg = el.querySelector('.cake-msg');
  var blowBtn = el.querySelector('.blow-btn');
  var after = el.querySelector('.after');
  var THRESHOLD = 0.1, HOLD_MS = 300, COOLDOWN_MS = 450;
  var candles = [], finished = false, stream = null, audioCtx = null, raf = null;

  holder.style.setProperty('--cols', Math.min(12, Math.max(1, Math.ceil(C.age / 2))));
  for (var i = 0; i < C.age; i++) {
    var b = document.createElement('button');
    b.className = 'candle';
    b.setAttribute('aria-label', 'Candle ' + (i + 1));
    b.innerHTML = '<span class="flame"></span>';
    b.style.setProperty('--d', (Math.random() * 0.8).toFixed(2) + 's');
    holder.appendChild(b);
    candles.push(b);
  }

  function lit() {
    var out = [];
    candles.forEach(function (c, i) { if (!c.classList.contains('out')) out.push(i); });
    return out;
  }
  function stopMic() {
    if (raf) cancelAnimationFrame(raf);
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    if (audioCtx) audioCtx.close();
    stream = null; audioCtx = null; raf = null;
  }
  function finish() {
    if (finished) return;
    finished = true;
    stopMic();
    msg.textContent = 'Wish made ✨';
    blowBtn.hidden = true;
    after.hidden = false;
    window.Confetti.burst({ count: 220 });
  }
  function blowOut(indices) {
    indices.forEach(function (i) { candles[i].classList.add('out'); });
    var left = lit().length;
    if (!left) { finish(); return; }
    msg.textContent = left + (left === 1 ? ' candle' : ' candles') + ' to go…';
  }

  holder.addEventListener('click', function (e) {
    var c = e.target.closest('.candle');
    if (!c || c.classList.contains('out') || finished) return;
    blowOut([candles.indexOf(c)]);
  });

  blowBtn.addEventListener('click', function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AC) {
      msg.textContent = 'Tap the candles instead! 👆';
      return;
    }
    blowBtn.disabled = true;
    msg.textContent = 'Listening… blow! 🌬️';
    audioCtx = new AC();               // created inside the tap so iOS allows it
    if (audioCtx.resume) audioCtx.resume();
    // If the permission prompt is ignored/dismissed the promise can hang forever: nudge toward tapping.
    var nudge = setTimeout(function () {
      if (!stream && !finished) msg.textContent = 'Mic not cooperating? Just tap the candles! 👆';
    }, 5000);
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
      clearTimeout(nudge);
      if (finished) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s;
      var an = audioCtx.createAnalyser();
      an.fftSize = 1024;
      audioCtx.createMediaStreamSource(s).connect(an);
      var buf = new Float32Array(an.fftSize), loudSince = 0, cooldownUntil = 0;
      (function loop(t) {
        an.getFloatTimeDomainData(buf);
        var sum = 0;
        for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        var rms = Math.sqrt(sum / buf.length);
        if (rms > THRESHOLD && t > cooldownUntil) {
          if (!loudSince) loudSince = t;
          if (t - loudSince >= HOLD_MS) {
            blowOut(L.pickToExtinguish(lit()));
            loudSince = 0;
            cooldownUntil = t + COOLDOWN_MS;
          }
        } else if (rms <= THRESHOLD) {
          loudSince = 0;
        }
        if (!finished) raf = requestAnimationFrame(loop);
      })(performance.now());
    }).catch(function (err) {
      clearTimeout(nudge);
      console.warn('Mic unavailable', err);
      stopMic();
      blowBtn.disabled = false;
      msg.textContent = 'No mic? No problem — tap the candles instead! 👆';
    });
  });
});
