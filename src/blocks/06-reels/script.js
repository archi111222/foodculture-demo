/* uses: core, catalog */
(function () {
  var root = FK.start('vb-fkreels', 1);
  if (!root) return;
  FK.typo(root);
  var sec = root.querySelector('.rb'), view = root.querySelector('.rb-view'), track = root.querySelector('.rb-track');
  var PAUSE = 3600, GROW = .16;        // пауза между роликами, мс; насколько средний ролик крупнее

  // ролик из каталога: название — подпись в окне, краткое описание — наклейка, первое фото — обложка
  function toReel(p, i) {
    var f = FK.fields(p), ph = FK.photos(p)[0], n = parseFloat(f['порядок']);
    return { title: FK.clean(p.title), note: FK.clean(p.descr), poster: ph ? ph.src : '', loop: f['видео в ленте'] || f['видео'] || '', full: f['видео со звуком'] || '',
      wide: /горизонт/i.test(f['формат'] || ''), order: isNaN(n) ? 1e6 + i : n };
  }
  function tileHTML(r, i) {
    return '<button type="button" class="rb-t" data-rbi="' + i + '" aria-label="Смотреть со звуком: ' + FK.esc(r.title) + '"><span class="rb-fx" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg"><path class="h"/><path class="o"/></svg></span>' +
      '<span class="rb-m"' + (r.poster ? ' style="background-image:url(\'' + FK.esc(r.poster) + '\')"' : '') + '><video muted playsinline loop preload="none" poster="' + FK.esc(r.poster) + '" data-src="' + FK.esc(r.loop) + '" aria-hidden="true" onplaying="this.classList.add(\'pl\')"></video>' +
      '<span class="rb-snd" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>Со звуком</span></span></button>';
  }
  function add(tag, cls, html) { var x = document.createElement(tag); x.className = cls; if (html) x.innerHTML = html; return x; }

  function start(reels) {
    if (!reels.length) { view.style.display = 'none'; return; }
    var N = reels.length, one = reels.map(tileHTML).join('');
    track.innerHTML = one + one + one;       // три копии — лента бесконечна в обе стороны
    var tiles = [].map.call(track.children, function (el) { return { el: el, pic: el.querySelector('.rb-m'), fx: el.firstChild, svg: el.firstChild.firstChild, q: 0, drawn: -1 }; });
    var arrows = view.appendChild(add('div', 'rb-phone',
      '<button type="button" class="rb-pa l" data-rb="-1" aria-label="Предыдущий рилс">' + FK.icon('fkreels-i-chev-l') + '</button><button type="button" class="rb-pa r" data-rb="1" aria-label="Следующий рилс">' + FK.icon('fkreels-i-chev') + '</button>'));
    var note = view.appendChild(add('div', 'rb-stk')), cursor = sec.appendChild(add('span', 'rb-cur', FK.icon('fkreels-i-left') + 'Листайте' + FK.icon('fkreels-i-arr')));
    note.setAttribute('aria-live', 'polite'); cursor.setAttribute('aria-hidden', 'true');

    // ---- книжный вырез: q от 0 (прямоугольник) до 1 (книга), g — отступ наружу ----
    function book(W, H, q, g) {
      var R = .68 * W, d = R - Math.sqrt(R * R - W * W / 4), P = [], step = Math.max(2, W / 90), x;
      function top(x) { var dx = Math.min(x, W - x); return q * (R - Math.sqrt((R + g) * (R + g) - dx * dx)) - (1 - q) * g; }
      function bottom(x) { var dx = Math.min(x, W - x); return (1 - q) * (H + g) + q * (H - d + R - Math.sqrt((R - g) * (R - g) - dx * dx)); }
      function put(x, y) { P.push(x.toFixed(1) + ' ' + y.toFixed(1)); }
      for (x = -g; x <= W + g + .01; x += step) put(x, top(x));
      put(W + g, top(W + g));
      for (x = W + g; x >= -g - .01; x -= step) put(x, bottom(x));
      put(-g, bottom(-g));
      return 'M' + P.join('L') + 'Z';
    }
    var masks = {};
    function mask(q) {
      return masks[q] || (masks[q] = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + picW + ' ' + picH + '" preserveAspectRatio="none"><path d="' + book(picW, picH, q, 0) + '"/></svg>') + '")');
    }
    function shape(t, q) {
      var cut = q > 0 ? mask(q) : 'none', s = 1 + GROW * q, W = picW * s, H = picH * s, pad = 26;
      t.pic.style.webkitMaskImage = cut; t.pic.style.maskImage = cut;
      t.fx.style.opacity = q; t.el.style.zIndex = q > .5 ? 2 : 1;
      if (q <= 0) return;
      t.svg.setAttribute('viewBox', -pad + ' ' + -pad + ' ' + (W + 2 * pad).toFixed(1) + ' ' + (H + 2 * pad).toFixed(1));
      t.svg.setAttribute('width', (W + 2 * pad).toFixed(1)); t.svg.setAttribute('height', (H + 2 * pad).toFixed(1));
      t.svg.firstChild.setAttribute('d', book(W, H, q, 16)); t.svg.lastChild.setAttribute('d', book(W, H, q, 8));
    }

    // ---- движение: pos догоняет goal ----
    var picW = 0, picH = 0, tileW = 0, step = 0, loop = 0, lefts = [], pos = 0, goal = 0, raf = 0, nextAt = 0, hold = 0;
    var visible = false, hover = false, down = false, moved = false, active = -1, notes = 0;
    function measure() {
      picW = tiles[0].pic.offsetWidth; picH = tiles[0].pic.offsetHeight; masks = {};
      lefts = tiles.map(function (t) { t.drawn = -1; return t.el.offsetLeft; });
      tileW = tiles[0].el.offsetWidth; step = lefts[1] - lefts[0]; loop = lefts[N] - lefts[0];
    }
    function zero() { return lefts[0] + tileW / 2 - view.clientWidth / 2; }
    function snap(p) { return Math.round((p - zero()) / step) * step + zero(); }
    function shift() { return -(((pos % loop) + loop) % loop + loop); }
    function run() { if (!raf && visible) raf = requestAnimationFrame(frame); }
    function wait(ms) { hold = performance.now() + (ms || 2500); nextAt = 0; }
    function frame(now) {
      raf = 0;
      if (!visible || !loop) return;
      if (!FK.calm.matches && !hover && !down && now > hold && now > nextAt && !FK.locked()) { goal = snap(goal) + step; nextAt = now + PAUSE; }
      else if (!down) goal = snap(goal);
      pos += (goal - pos) * .12;
      var tx = shift(), mid = view.clientWidth / 2, best = -1, bestQ = 0;
      track.style.transform = 'translate3d(' + tx + 'px,0,0)';
      tiles.forEach(function (t, k) {
        var q = Math.max(0, 1 - Math.abs(tx + lefts[k] + tileW / 2 - mid) / step), r = Math.round(q * 40) / 40;
        if (q > 0 || t.q) { t.el.style.setProperty('--k', q.toFixed(3)); if (r !== t.drawn) { t.drawn = r; shape(t, r); } t.q = q; }
        if (q > bestQ) { bestQ = q; best = k; }
      });
      var i = bestQ > .55 ? best % N : -1;
      if (i !== active) { active = i; sticker(i); }
      raf = requestAnimationFrame(frame);
    }
    function sticker(i) {
      note.classList.remove('on');
      if (i < 0 || !reels[i].note) return;
      var place = 'p' + notes++ % 4;
      setTimeout(function () {
        if (active !== i) return;
        note.textContent = reels[i].note;
        note.className = 'rb-stk ' + place;
        void note.offsetWidth;
        note.classList.add('on');
      }, 260);
    }
    function refit() { measure(); goal = snap(goal); }
    measure(); goal = pos = zero();
    addEventListener('resize', refit); addEventListener('load', refit);
    if (window.ResizeObserver) new ResizeObserver(refit).observe(view);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; if (visible) nextAt = performance.now() + 1800; run(); }, { rootMargin: '200px 0px' }).observe(sec);
      // играют только ролики, которые видно
      var watch = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var v = e.target.querySelector('video');
          if (!e.isIntersecting) { v.pause(); return; }
          if (FK.calm.matches) return;
          if (!v.src) v.src = v.dataset.src;
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        });
      }, { root: view, threshold: .2 });
      tiles.forEach(function (t) { watch.observe(t.el); });
    } else { visible = true; run(); }

    // ---- мышь и палец ----
    view.addEventListener('mouseenter', function () { hover = true; });
    view.addEventListener('mouseleave', function () { hover = false; nextAt = performance.now() + 1200; cursor.classList.remove('on'); });
    if (matchMedia('(hover:hover)').matches) view.addEventListener('pointermove', function (e) {
      var b = sec.getBoundingClientRect();
      cursor.style.transform = 'translate(' + (e.clientX - b.left + 18) + 'px,' + (e.clientY - b.top + 18) + 'px)';
      cursor.classList.toggle('on', !down);
    });
    arrows.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rb]');
      if (b) { e.stopPropagation(); goal = snap(goal) + b.dataset.rb * step; wait(4000); run(); }
    });
    var x0 = 0, goal0 = 0, lastX = 0, speed = 0;
    view.addEventListener('pointerdown', function (e) { down = true; moved = false; x0 = lastX = e.clientX; goal0 = goal; speed = 0; });
    view.addEventListener('pointermove', function (e) {
      if (!down) return;
      if (!moved && Math.abs(e.clientX - x0) > 5) { moved = true; try { view.setPointerCapture(e.pointerId); } catch (_) {} view.classList.add('drag'); }
      if (!moved) return;
      pos = goal = goal0 - (e.clientX - x0);
      speed = e.clientX - lastX; lastX = e.clientX;
      run();
    });
    function up() {
      if (!down) return;
      down = false;
      view.classList.remove('drag');
      if (moved) { goal = snap(goal - speed * 14); wait(); }
    }
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    // боковой ролик по нажатию встаёт в центр, центральный открывается со звуком
    track.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
      var el = e.target.closest('.rb-t');
      if (!el) return;
      var k = tiles.map(function (t) { return t.el; }).indexOf(el), r = reels[k % N];
      if (tiles[k].q < .55) { goal = snap(goal + shift() + lefts[k] + tileW / 2 - view.clientWidth / 2); wait(4000); run(); return; }
      FK.emit('fk:open', { kind: 'reel', src: r.full || r.loop, poster: r.poster, cap: r.title, wide: r.wide });
    }, true);
  }

  FK.cat(FK.PART.reels).then(function (products) {
    start(products.map(toReel).filter(function (r) { return r.loop; }).sort(function (a, b) { return a.order - b.order; }));
  });
})();
