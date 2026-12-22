/* uses: core, frames, catalog */
(function () {
  var root = FK.start('vb-fkfood');
  if (!root) return;
  var ORDER = ['Все', 'Азия', 'Русская', 'Бургеры и пицца', 'Десерты', 'Напитки'];
  var grid = root.querySelector('.fd-grid'), filter = root.querySelector('.fd-filter'), group = 'Все', rests = [], lastCols = 0;
  var CHEV = FK.icon('fkfood-i-chev', 'ico fd-chev');

  // ---- карточки ----
  // стрелка не отрывается от последнего слова названия
  function nameHTML(name) {
    var n = FK.esc(name), i = n.lastIndexOf(' ') + 1;
    return n.slice(0, i) + '<span class="nw">' + n.slice(i) + CHEV + '</span>';
  }
  function logoHTML(r) {
    if (r.lg) return '<span class="fd-lg has-img" aria-hidden="true"><img src="' + r.lg + '" alt="" loading="lazy" decoding="async"></span>';
    return r.soon ? '' : '<span class="fd-lg" aria-hidden="true">Лого</span>';
  }
  function photoHTML(r) {
    if (r.pv) return '<img class="fd-pv" src="' + r.pv + '" alt="" loading="lazy" decoding="async" onload="this.classList.add(\'ld\')" onerror="this.classList.add(\'ld\')">';
    if (r.soon) return '';
    return '<span class="fd-ph"><span class="pic-i" aria-hidden="true"></span><span>Фото блюда</span></span>';
  }
  function cardHTML(r) {
    return '<article class="fd-c" data-g="' + FK.esc(r.groups.join('|')) + '"><button type="button" class="fd-open" data-rest="' + r.uid + '">' +
      '<span class="fd-im' + (r.pv || r.soon ? ' has-pv' : '') + '">' + photoHTML(r) + '<span class="fd-lgw">' + logoHTML(r) + '</span>' +
      '<span class="fd-tx">' + logoHTML(r) + '<b class="fd-n">' + nameHTML(r.name) + '</b><span class="fd-k">' + FK.text(r.cui) + '</span></span></span></button>' +
      (r.n ? '<button type="button" class="fd-lnk" data-map="' + FK.esc(r.n) + '" aria-label="' + FK.esc(r.name) + ': показать на схеме">Показать на схеме ' + FK.icon('fkfood-i-chev') + '</button>' : '') +
      '</article>';
  }
  function menuHTML() {
    return '<div class="fd-menu-w"><a class="fd-menu" href="#menu" data-pod-url="' + FK.PODNOS + '"><span class="fd-menu-sq"><span class="fd-qsq" aria-hidden="true"><svg class="fd-qr"><use href="#fkfood-i-qr-l"/></svg></span>' +
      '<span class="fd-menu-t"><b>Всё меню <span class="nw">фудхолла' + CHEV + '</span></b><small>Электронное меню — закажи по QR-коду</small></span></span></a>' +
      '<button type="button" class="fd-rl" data-rules>Правила<span class="rl-x"> фудхолла</span></button></div>';
  }
  function cols() { return parseInt(getComputedStyle(grid).getPropertyValue('--cols'), 10) || 5; }
  function render() {
    var bare = function (r) { return r.soon && !r.pv; };      // «скоро» без фото — в конец
    lastCols = cols();
    grid.innerHTML = rests.filter(function (r) { return !bare(r); }).concat(rests.filter(bare)).map(cardHTML).join('') + menuHTML();
    FK.typo(grid);
    applyFilter();
  }

  // ---- фильтр по кухне ----
  function renderFilter() {
    var have = { 'Все': 1 };
    rests.forEach(function (r) { r.groups.forEach(function (g) { have[g] = 1; }); });
    var names = ORDER.filter(function (g) { return have[g]; }).concat(Object.keys(have).filter(function (g) { return ORDER.indexOf(g) < 0; }));
    filter.innerHTML = names.map(function (g) { return '<button type="button" data-g="' + FK.esc(g) + '" aria-pressed="' + (g === group) + '">' + FK.esc(g) + '</button>'; }).join('');
    FK.typo(filter);
  }
  function applyFilter() {
    var shown = 0, c = cols();
    grid.querySelectorAll('.fd-c').forEach(function (a) {
      a.hidden = group !== 'Все' && a.getAttribute('data-g').split('|').indexOf(group) < 0;
      if (!a.hidden) shown++;
    });
    // плитка «Всё меню» занимает остаток последнего ряда или целый ряд
    var span = c - shown % c, w = grid.querySelector('.fd-menu-w');
    w.style.setProperty('--sp', span);
    w.classList.toggle('bar', span === c);
    w.firstChild.classList.toggle('bar', span === c);
    fitAll();
  }

  // ---- название или кухня чуть длиннее строки — немного уменьшаем вместо переноса ----
  function lines(el) { return Math.round(el.getBoundingClientRect().height / (parseFloat(getComputedStyle(el).lineHeight) || 1)); }
  function fit(el, min) {
    el.style.fontSize = '';
    if (lines(el) < 2) return;
    var base = parseFloat(getComputedStyle(el).fontSize), f = base;
    while (lines(el) > 1 && f - .5 >= base * min) { f -= .5; el.style.fontSize = f + 'px'; }
    if (lines(el) > 1) el.style.fontSize = '';
  }
  function fitAll() {
    grid.querySelectorAll('.fd-n').forEach(function (n) { fit(n, .84); });
    grid.querySelectorAll('.fd-k').forEach(function (k) { fit(k, .86); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
  var fitLater = 0;
  addEventListener('resize', function () {
    if (!rests.length) return;
    if (cols() !== lastCols) render();
    else { clearTimeout(fitLater); fitLater = setTimeout(fitAll, 120); }
  });

  // ---- телефон: фильтр прилипает под шапкой, после нажатия остаётся на месте, новый список встаёт сразу под ним ----
  var mark = document.createElement('div'), gap = 14, swap = 0;
  mark.className = 'fd-sent'; mark.setAttribute('aria-hidden', 'true');
  filter.parentNode.insertBefore(mark, filter);
  function pinTop() { return parseFloat(getComputedStyle(filter).top) || 0; }
  function gridTop() { return grid.getBoundingClientRect().top - new DOMMatrix(getComputedStyle(grid).transform).m42; }     // без сдвига, с которым меняется список
  function ownTop() { return gridTop() - gap - filter.offsetHeight; }     // где фильтр стоял бы, если бы не прилип
  function pinned() {
    var b = filter.getBoundingClientRect();
    if (b.top > pinTop() + 1) gap = gridTop() - b.bottom;
    return matchMedia('(max-width:760px)').matches && ownTop() <= pinTop() + 1;
  }
  function keepPinned() {
    var y = Math.round(scrollY + ownTop() - pinTop()), max = document.documentElement.scrollHeight - innerHeight;
    if (y > max) grid.style.marginBottom = Math.ceil(y - max) + 'px';
    FK.jump(y);
  }
  function update() { filter.classList.toggle('stuck', pinned()); }
  addEventListener('scroll', FK.perFrame(update), { passive: true });
  addEventListener('resize', update);
  function choose(btn) {
    var wasPinned = pinned();
    group = btn.getAttribute('data-g');
    filter.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
    clearTimeout(swap);
    grid.classList.add('fd-sw');
    swap = setTimeout(function () {
      grid.style.marginBottom = '';
      applyFilter();
      if (wasPinned) keepPinned();
      update();
      requestAnimationFrame(function () { requestAnimationFrame(function () { grid.classList.remove('fd-sw'); }); });
    }, FK.calm.matches ? 0 : 170);
  }

  root.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('.fd-filter button'))) { if (t.getAttribute('data-g') !== group) choose(t); }
    else if ((t = e.target.closest('[data-pod-url]'))) { e.preventDefault(); FK.emit('fk:open', { kind: 'pod', url: t.getAttribute('data-pod-url') }); }
    else if (e.target.closest('[data-rules]')) FK.emit('fk:open', { kind: 'rules' });
    else if ((t = e.target.closest('[data-map]'))) FK.emit('fk:map', { n: t.getAttribute('data-map') });
    else if ((t = e.target.closest('[data-rest]'))) FK.emit('fk:open', { kind: 'rest', id: t.getAttribute('data-rest') });
  });

  FK.band(root); FK.typo(root);
  FK.catLive(FK.PART.rest, function (products) {
    rests = FK.restList = FK.toRests(products);
    grid.removeAttribute('aria-busy');
    grid.classList.add('fd-in');
    renderFilter(); render();
  });
})();
