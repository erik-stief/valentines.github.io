App.register('gate', function (el) {
  'use strict';
  var C = window.CONTENT, L = window.BdayLogic;
  var unlock = new Date(C.unlockAt);
  var countdown = el.querySelector('.countdown');
  var form = el.querySelector('.question');
  var input = form.querySelector('input');
  var msg = form.querySelector('.q-msg');
  var wrong = (C.secret.wrong && C.secret.wrong.length) ? C.secret.wrong : ['Nope! Try again 😜'];
  var wrongIdx = 0, timer = null;
  form.querySelector('.q-text').textContent = C.secret.question;

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function setUnit(name, v) { el.querySelector('[data-unit="' + name + '"]').textContent = v; }

  function tick() {
    var p = L.timeParts(unlock.getTime() - App.now().getTime());
    if (p.done) {
      if (timer) clearInterval(timer);
      countdown.hidden = true;
      form.hidden = false;
      return true;
    }
    setUnit('days', p.days);
    setUnit('hours', pad(p.hours));
    setUnit('minutes', pad(p.minutes));
    setUnit('seconds', pad(p.seconds));
    return false;
  }
  if (!tick()) timer = setInterval(tick, 1000);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (L.isCorrect(input.value, C.secret.answers)) {
      msg.textContent = "It's really you! 🥳";
      if (window.Music) window.Music.start();   // inside her tap, so the browser allows sound
      input.disabled = true;
      setTimeout(function () { App.next('gate'); }, 800);
      return;
    }
    msg.textContent = wrong[wrongIdx++ % wrong.length];
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
  });
});
