/* dots — точки под рядом карточек, который листают вбок на телефоне */
(function () {
  var FK = window.FK;
  if (FK.dots) return;
  FK.dots = function (box, cls) {
    var cards = [].slice.call(box.children), n = cards.length;
    if (n < 2) return;
    var bar = document.createElement('div');
    bar.className = cls;
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Карточки');
    bar.innerHTML = cards.map(function (c, i) { return '<button type="button" aria-label="Карточка ' + (i + 1) + ' из ' + n + '"></button>'; }).join('');
    box.parentNode.insertBefore(bar, box.nextSibling);
    var dots = [].slice.call(bar.children);
    function mark() {
      var step = cards[1].offsetLeft - cards[0].offsetLeft || 1, max = box.scrollWidth - box.clientWidth;
      var i = max > 4 && box.scrollLeft >= max - 4 ? n - 1 : Math.min(n - 1, Math.max(0, Math.round(box.scrollLeft / step)));
      dots.forEach(function (b, k) { b.classList.toggle('on', k === i); });
    }
    box.addEventListener('scroll', FK.perFrame(mark), { passive: true });
    addEventListener('resize', mark); addEventListener('load', mark); mark();
    bar.addEventListener('click', function (e) {
      var i = dots.indexOf(e.target.closest('button'));
      if (i >= 0) box.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: 'smooth' });
    });
  };
})();
