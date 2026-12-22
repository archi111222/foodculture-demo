/* uses: core, frames, dots */
(function () {
  var root = FK.start('vb-fkwho', 1);
  if (!root) return;
  var row = root.querySelector('.sc-cards'), cards = [].slice.call(row.children);

  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-nb]');
    if (t) FK.emit('fk:open', { kind: 'nb', name: t.textContent.replace(/\s+/g, ' ').trim() });
    else if (e.target.closest('[data-rules]')) FK.emit('fk:open', { kind: 'rules' });
  });

  FK.dots(row, 'sc-dots');

  // строки «Рядом» одной высоты, а пока карточки листаются — и тексты
  function level(sel, on) {
    var l = [].slice.call(row.querySelectorAll(sel)), h = 0;
    l.forEach(function (x) { x.style.minHeight = ''; });
    if (!on) return;
    l.forEach(function (x) { h = Math.max(h, x.offsetHeight); });
    l.forEach(function (x) { x.style.minHeight = h + 'px'; });
  }
  function levelAll() { level('.sc-nb', true); level('.sc-tx', matchMedia('(max-width:1279px)').matches); }
  levelAll();
  addEventListener('resize', levelAll); addEventListener('load', levelAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(levelAll);

  // карточки появляются, когда ряд доезжает до экрана
  function reveal() {
    var on = FK.calm.matches || row.getBoundingClientRect().top < innerHeight * .85;
    cards.forEach(function (c) { c.classList.toggle('on', on); });
  }
  addEventListener('scroll', FK.perFrame(reveal), { passive: true });
  addEventListener('resize', reveal);
  reveal();

  FK.band(root); FK.typo(root);
})();
