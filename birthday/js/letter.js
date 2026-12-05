App.register('letter', function (el) {
  'use strict';
  var C = window.CONTENT;
  var env = el.querySelector('.envelope');
  var hint = el.querySelector('.env-hint');
  var letter = el.querySelector('.letter');
  var next = el.querySelector('.next');

  letter.querySelector('.greeting').textContent = C.letter.greeting || 'My Love,';
  var paras = letter.querySelector('.paras');
  C.letter.paragraphs.forEach(function (t) {
    var p = document.createElement('p');
    p.textContent = t;
    paras.appendChild(p);
  });
  letter.querySelector('.closing').textContent = C.letter.closing || '';
  letter.querySelector('.signature').textContent = C.letter.signature || '';

  // Same proven approach as the Valentine's letter: reveal anything near/above the fold on scroll.
  function revealInView() {
    letter.querySelectorAll('.reveal:not(.visible)').forEach(function (n) {
      if (n.getBoundingClientRect().top < window.innerHeight * 0.9) n.classList.add('visible');
    });
  }
  window.addEventListener('scroll', revealInView, { passive: true });
  window.addEventListener('resize', revealInView);

  env.addEventListener('click', function () {
    if (env.classList.contains('open')) return;
    env.classList.add('open');
    hint.hidden = true;
    setTimeout(function () {
      env.hidden = true;
      letter.hidden = false;
      next.hidden = false;
      letter.querySelectorAll('.greeting, .paras p, .closing, .signature').forEach(function (n) {
        n.classList.add('reveal');
      });
      setTimeout(revealInView, 50);
    }, 1000);
  });
});
