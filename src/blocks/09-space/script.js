/* uses: core, frames, catalog */
(function () {
  var root = FK.start('vb-fksp', 1);
  if (!root) return;
  var rec = root.closest('.t-rec'), esc = FK.esc;
  function $(id) { return root.querySelector('#' + id); }

  // ================= план этажа: координаты [x1, y1, x2, y2] =================
  // клетки корнеров: ключ — «Номер на схеме» из каталога
  var CELL = {
    1: [296, 242, 408, 296], 3: [354, 300, 408, 354], 4: [412, 300, 466, 354], 5: [296, 372, 408, 408], 6: [296, 412, 408, 466], 7: [478, 458, 532, 512],
    8: [562, 410, 616, 464], 9: [562, 352, 616, 406], 10: [620, 352, 703, 406], 11: [707, 352, 790, 406], 12: [546, 190, 600, 244], 13: [604, 190, 658, 244],
    14: [662, 190, 716, 244], 15: [720, 190, 774, 244], 16: [840, 488, 894, 542], 17: [840, 80, 894, 134], 18: [412, 242, 466, 296], 19: [128, 276, 200, 354],
    20: [840, 265, 894, 319], 21: [204, 242, 252, 354]
  };
  // короткие подписи плиток — только если это тот же корнер, что в каталоге; под ними — вторая строка
  var SHORT = {
    1: 'Koreana Light', 3: 'Chang', 4: 'Пури Гули', 5: 'Double Bubble Tea', 6: 'ББ&Бургерс', 7: 'PIMS', 8: 'Bổ', 9: 'Ikigai', 10: 'В Питере — Лепить', 11: 'Маргаретти', 12: 'Humbl',
    13: 'Олашка', 14: 'Годзи', 15: 'The Choco', 16: 'ONTAP', 17: 'Эспрессо Тони', 18: 'EyePhoto', 19: 'Бильярд', 20: 'Memopix', 21: 'NeoFun'
  };
  var UNDER = { 18: ['фото радужки'], 19: ['2-й уровень', '(антресоль)'], 20: ['фотобудка'] };
  var SOON = [['v2', [256, 300, 350, 354], 'g'], ['v5', [296, 470, 408, 504], 'o'], ['v3a', [620, 410, 703, 464], 'g'], ['v3b', [707, 410, 790, 464], 'o']];      // «Скоро открытие»: зелёные и оранжевые
  var ZONE = [
    { k: 'z-stage', b: [614, 261, 722, 335], t: 'Сцена' },
    { k: 'z-win', b: [300, 546, 894, 570], t: 'Места с видом на Исаакиевский собор' },
    { k: 'z-win2', b: [898, 80, 920, 570], t: 'Места у окна', down: true },
    { k: 'z-kroom', b: [256, 242, 292, 296], t: 'Детская комната', icon: 'kids' }
  ];
  var SERVICE = [
    { k: 'wc', b: [-20, 180, 50, 272], t: 'Туалеты', icon: 'wc', size: 28 },
    { k: 'es1', b: [54, 180, 124, 272], t: 'Эскалатор', icon: 'es', size: 28 },
    { k: 'el1', b: [484, 226, 524, 262], t: 'Лифт', icon: 'lift', size: 22, round: true },
    { k: 'el2', b: [731, 284, 763, 316], t: 'Лифт', icon: 'lift', size: 22 },
    { k: 'es2', b: [840, 190, 894, 244], t: 'Эскалатор', icon: 'es', size: 26 }
  ];
  // соседи этажа: место в каталоге «Рядом» ищем по названию
  var BIG = [
    { k: 'mir', b: [10, 80, 738, 160], t: 'Кинотеатр «Мираж ПИК»', x: 374, y: 120, w: 118, h: 50, src: 'https://static.tildacdn.com/tila3530-3331-4163-b363-623535643039/mirage-pik.png' },
    { k: 'col', b: [-20, 372, 272, 570], t: 'Colizeum', x: 126, y: 471, w: 150, h: 24, src: 'https://static.tildacdn.com/tila6232-3533-4161-b135-656666656536/colizeum.png' }
  ];
  var VIEW = { x: -65, y: 64, w: 1030, h: 522 };         // весь план
  var PATTERN = 'https://static.tildacdn.com/tila3035-3635-4732-b065-393866613238/pattern-w.svg';

  // ================= рисунок =================
  var places = [];         // рестораны и места «Рядом» с номером
  function at(n) { return places.filter(function (p) { return p.n === String(n); })[0]; }
  function mid(b) { return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }
  function rect(b, cls, more) { return '<rect class="' + cls + '"' + (more || '') + ' x="' + b[0] + '" y="' + b[1] + '" width="' + (b[2] - b[0]) + '" height="' + (b[3] - b[1]) + '"/>'; }
  function image(src, x, y, w, h) { return '<image class="tl-lg" href="' + src + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" preserveAspectRatio="xMidYMid meet"/>'; }
  function line(t, x, y, cls, more) { return '<text class="' + cls + '"' + (more || '') + ' x="' + x + '" y="' + y + '">' + esc(t) + '</text>'; }
  function lines(list, x, y, cls, size, more) {
    return '<text class="' + cls + '"' + (more || '') + ' x="' + x + '" y="' + y + '">' + list.map(function (t, i) {
      return '<tspan x="' + x + '" dy="' + (i ? size * 1.1 : -(list.length - 1) * size * .55).toFixed(1) + '">' + esc(t) + '</tspan>';
    }).join('') + '</text>';
  }
  function key(k) { return ' data-k="' + k + '"'; }
  function button(label) { return ' tabindex="0" role="button" aria-label="' + esc(label) + '"'; }
  function iconTile(c, size, icon, k, tip) {
    var s = size / 2;
    return '<g class="pgt"' + key(k) + (tip ? ' data-tip="' + esc(tip) + '"' : '') + '><rect x="' + (c[0] - s - 4) + '" y="' + (c[1] - s - 4) + '" width="' + (size + 8) + '" height="' + (size + 8) + '"/>' +
      '<use href="#fksp-pg-' + icon + '" x="' + (c[0] - s) + '" y="' + (c[1] - s) + '" width="' + size + '" height="' + size + '"/></g>';
  }
  function zone(z) {
    var c = mid(z.b), box = rect(z.b, 'zn ' + z.k, key(z.k));
    if (z.icon) return box + iconTile(c, 24, z.icon, z.k, z.t);
    return box + lines([z.t], c[0], c[1], 'zn-t ' + z.k, 10, (z.down ? ' transform="rotate(90 ' + c[0] + ' ' + c[1] + ')"' : '') + key(z.k));
  }
  function service(x) {
    if (!x.round) return rect(x.b, 'fb svc', key(x.k));
    var c = mid(x.b), at = ' cx="' + c[0] + '" cy="' + (c[1] + 6) + '"';
    return '<circle class="atr"' + at + ' r="34"/><circle class="atr-in"' + at + ' r="22"/>';
  }
  function soon(k, b, color) {
    var c = mid(b), wide = b[2] - b[0] > 100;
    return '<g class="vac vac-' + color + '"' + key(k) + '>' + rect(b, 'vc-b') + rect(b, 'vc-p', ' fill="url(#vac-pt)"') +
      lines(wide ? ['Скоро открытие'] : ['Скоро', 'открытие'], c[0], c[1], 'vac-t', 9) + '</g>';
  }
  // плитка корнера: логотип и название; текст ужимает fitNames по data-tw
  function tile(n, live, on) {
    var b = CELL[n], r = at(n);
    if (!r) return soon('vc' + n, b, +n % 2 ? 'g' : 'o');
    var same = SHORT[n] && FK.nameKey(r.name).indexOf(FK.nameKey(SHORT[n])) >= 0, name = same ? SHORT[n] : r.name, under = same ? UNDER[n] : null;
    var w = b[2] - b[0], h = b[3] - b[1], cx = mid(b)[0], logo = r.lgm || r.lg, max = ' data-tw="' + (w - 8) + '"', inside;
    if (logo && under && under.length > 1) {                 // логотип, две строки и название внизу
      var lw = w - 14, lh = Math.round(lw / 4.5), y = b[1] + 9;
      inside = image(logo, b[0] + 7, y, lw, lh) + under.map(function (t, i) { return line(t, cx, y + lh + 11 + i * 9, 'tl-s'); }).join('') + line(name, cx, b[3] - 10, 'tl-t', max);
    } else if (logo && h < 44 && w >= 100) {                  // низкая широкая: логотип слева, название справа
      var gh = h - 16, gw = Math.round(gh * 1.76), gx = b[0] + 12, words = name.split(' ');
      inside = image(logo, gx, b[1] + 8, gw, gh) + lines(words.length > 2 ? [words[0], words.slice(1).join(' ')] : [name], gx + gw + 9, mid(b)[1], 'tl-t tl-l', 8.8, ' data-tw="' + (b[2] - gx - gw - 18) + '"');
    } else if (logo) {
      var iw = Math.min(w - 12, w > 70 ? 84 : 42), ih = Math.min(h - 26, 26);
      inside = image(logo, cx - iw / 2, b[1] + 6 + (h - 26 - ih) / 2, iw, ih) + line(name, cx, b[3] - 10, 'tl-t', max);
    } else {                                                  // логотипа нет — только название
      var two = w < 70 && name.indexOf(' ') > 0 ? name.split(' ') : [name], cy = mid(b)[1] - (under ? 5 : 0);
      inside = lines(two, cx, cy, 'tl-t tl-c', 9.5, max) + (under ? line(under[0], cx, cy + (two.length > 1 ? 16 : 11), 'tl-s') : '');
    }
    return '<g class="fc' + (on ? ' on' : '') + '"' + key(n) + ' data-cn="' + n + '"' + (live ? button(r.name) : '') + '>' + rect(b, 'tl') + inside + '</g>';
  }
  function plan(live, on) {
    var order = Object.keys(CELL).filter(function (n) { return n !== on; }).concat(CELL[on] ? on : []);      // выбранная плитка рисуется последней, поверх соседей
    return '<path class="fl" d="M-30 170 H0 V70 H930 V580 H-30 Z"/>' +
      '<defs><pattern id="vac-pt" patternUnits="userSpaceOnUse" x="0" y="0" width="62.9" height="94.2"><image href="' + PATTERN + '" width="62.9" height="94.2" preserveAspectRatio="none"/></pattern></defs>' +
      ZONE.map(zone).join('') + BIG.map(function (x) { return rect(x.b, 'fb lm', key(x.k)); }).join('') + SERVICE.map(service).join('') +
      SOON.map(function (v) { return soon(v[0], v[1], v[2]); }).join('') +
      '<defs><filter id="fk-mono" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.078  0 0 0 0 0.188  0 0 0 0 0.125  -0.2126 -0.7152 -0.0722 1 0"/></filter></defs>' +
      BIG.map(function (x) { return '<g class="lmk"' + key(x.k) + ' data-near="' + esc(x.t) + '"' + (live ? button(x.t) : '') + '><image href="' + x.src + '" x="' + (x.x - x.w / 2) + '" y="' + (x.y - x.h / 2) + '" width="' + x.w + '" height="' + x.h + '" preserveAspectRatio="xMidYMid meet"><title>' + esc(x.t) + '</title></image></g>'; }).join('') +
      '<text class="st-t" transform="rotate(90 950 325)" x="950" y="325">ул. Ефимова</text>' +
      order.map(function (n) { return tile(n, live, n === on); }).join('') +
      SERVICE.map(function (x) { var c = mid(x.b); return iconTile([c[0], c[1] + (x.round ? 6 : 0)], x.size, x.icon, x.k, x.t); }).join('');
  }
  // длинное название ужимаем до ширины плитки
  function fitNames(svg) {
    svg.querySelectorAll('text.tl-t').forEach(function (t) {
      t.style.fontSize = '';
      var w = 0, max = +t.dataset.tw;
      try { w = t.getBBox().width; } catch (e) {}
      if (w > max) t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * max / w).toFixed(2) + 'px';
    });
  }

  // ================= схема на странице =================
  var map = $('sp-map'), tip = $('sp-tip'), wrap = $('sp-mapw'), zoomBar = root.querySelector('.sp-zoom'), hint = $('sp-hint2');
  var chosen = '', phone = matchMedia('(max-width:640px)');
  function isFull() { return root.classList.contains('sp-full'); }
  function openPlace(n) { var r = at(n); if (r) FK.emit('fk:open', r.near ? { kind: 'nb', name: r.name } : { kind: 'rest', id: r.uid }); }
  function openNear(name) { FK.emit('fk:open', { kind: 'nb', name: name }); }

  // ---- масштаб: s — во сколько раз ближе, cx/cy — центр кадра ----
  var now = { s: 1, cx: 0, cy: 0 }, target = null, raf = 0;
  var ratio = 0, spare = 0;        // на весь экран: пропорции экрана и запас рисунка вокруг кадра
  function frameSize(s) { var w = VIEW.w / s; return [w, ratio ? w * ratio : VIEW.h / s]; }
  function clamp(z) {
    var f = frameSize(z.s);
    function axis(c, from, size, part) { return part >= size ? from + size / 2 : Math.min(from + size - part / 2, Math.max(from + part / 2, c)); }
    return { s: z.s, cx: axis(z.cx, VIEW.x, VIEW.w, f[0]), cy: axis(z.cy, VIEW.y, VIEW.h, f[1]) };
  }
  function whole() { return { s: 1, cx: VIEW.x + VIEW.w / 2, cy: VIEW.y + VIEW.h / 2 }; }
  function buttons(z) {
    zoomBar.querySelector('[data-z="in"]').disabled = z.s >= 4.999;
    zoomBar.querySelector('[data-z="out"]').disabled = zoomBar.querySelector('[data-z="reset"]').disabled = z.s <= 1.001;
  }
  function show(z) {
    now = clamp(z);
    var f = frameSize(now.s), w = f[0] * (1 + 2 * spare), h = f[1] * (1 + 2 * spare);
    map.setAttribute('viewBox', [now.cx - w / 2, now.cy - h / 2, w, h].map(function (n) { return n.toFixed(1); }).join(' '));
    map.classList.toggle('zoomed', now.s > 1.001);
    buttons(target || now);
  }
  function glide(z) {
    z = clamp(z); target = z;
    cancelAnimationFrame(raf);
    if (FK.calm.matches) { target = null; show(z); return; }
    var from = now, t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / 260), e = 1 - Math.pow(1 - k, 3);
      if (k === 1) target = null;
      show({ s: from.s + (z.s - from.s) * e, cx: from.cx + (z.cx - from.cx) * e, cy: from.cy + (z.cy - from.cy) * e });
      if (k < 1) raf = requestAnimationFrame(step);
    })(t0);
  }
  function limit(s) { return Math.min(5, Math.max(1, s)); }
  // точка fx, fy кадра (0…1) остаётся под курсором
  function zoomAt(k, fx, fy) {
    var z = target || now, s = limit(z.s * k), a = frameSize(z.s), b = frameSize(s);
    if (Math.abs(s - z.s) < .001) return;
    glide({ s: s, cx: z.cx + (fx - .5) * (a[0] - b[0]), cy: z.cy + (fy - .5) * (a[1] - b[1]) });
  }
  zoomBar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-z]');
    if (!b || isFull()) return;
    if (b.dataset.z === 'reset') glide(whole()); else zoomAt(b.dataset.z === 'in' ? 1.5 : 1 / 1.5, .5, .5);
  });
  hint.textContent = (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl') + ' + колесо — приблизить';
  var hintTimer = 0;
  map.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) {
      var r = map.getBoundingClientRect();
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * (e.ctrlKey && Math.abs(e.deltaY) < 20 ? .02 : .0025)), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
      return;
    }
    hint.classList.add('on');
    clearTimeout(hintTimer); hintTimer = setTimeout(function () { hint.classList.remove('on'); }, 1400);
  }, { passive: false });

  // ---- приближенную схему тянут мышью ----
  var drag = null, moved = false;
  map.addEventListener('pointerdown', function (e) { if (now.s > 1.001 && !isFull()) { drag = { x: e.clientX, y: e.clientY, z: now, id: e.pointerId }; moved = false; } });
  addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved) {
      if (Math.abs(dx) + Math.abs(dy) < 5) return;
      moved = true;
      map.classList.add('dragging');
      try { map.setPointerCapture(e.pointerId); } catch (_) {}
    }
    var r = map.getBoundingClientRect(), v = map.viewBox.baseVal;
    cancelAnimationFrame(raf); target = null;
    show({ s: now.s, cx: drag.z.cx - dx / r.width * v.width, cy: drag.z.cy - dy / r.height * v.height });
  });
  addEventListener('pointerup', function () { drag = null; map.classList.remove('dragging'); });
  map.addEventListener('click', function (e) { if (moved) { e.stopImmediatePropagation(); moved = false; } }, true);

  // ---- подсветка плитки: выбранная поднимается над соседями, потом возвращается на своё место ----
  function raise(g) {
    clearTimeout(g._t);
    if (!g._place) { g._place = document.createComment(''); g.parentNode.insertBefore(g._place, g); }
    if (g !== g.parentNode.lastElementChild) { g.parentNode.appendChild(g); void getComputedStyle(g).transform; }
  }
  function lower(g) {
    clearTimeout(g._t);
    g._t = setTimeout(function () {
      if (g.classList.contains('on') || !g._place || !g._place.parentNode || document.activeElement === g) return;
      g._place.parentNode.replaceChild(g, g._place); g._place = null;
    }, 450);
  }
  function choose(n, up) {
    if (n === chosen) return;
    chosen = n;
    map.querySelectorAll('.on').forEach(function (g) { g.classList.remove('on'); if (g._place) lower(g); });
    map.classList.toggle('has-on', !!n);
    var g = n && map.querySelector('.fc[data-cn="' + n + '"]');
    if (!g) return;
    if (up) raise(g);
    g.classList.add('on');
  }
  function unchoose() { choose(''); tip.hidden = true; }
  function tileOf(e) { return e.target.closest('[data-cn]'); }
  function nearOf(e) { return e.target.closest('[data-near]'); }
  map.addEventListener('mouseover', function (e) { var g = tileOf(e); choose(g ? g.dataset.cn : '', true); });
  map.addEventListener('mouseleave', unchoose);
  map.addEventListener('focusin', function (e) { var g = tileOf(e); if (g) choose(g.dataset.cn); });
  function press(e) { var g = tileOf(e), l = nearOf(e); if (g) openPlace(g.dataset.cn); else if (l) openNear(l.dataset.near); return g || l; }
  map.addEventListener('click', function (e) { if (!isFull()) press(e); });
  map.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && press(e)) e.preventDefault(); });
  // подпись у курсора: туалеты, лифт, эскалатор, детская
  map.addEventListener('mousemove', function (e) {
    var g = e.target.closest('[data-tip]');
    tip.hidden = !g;
    if (!g) return;
    var b = wrap.getBoundingClientRect();
    tip.textContent = g.dataset.tip;
    tip.style.left = e.clientX - b.left + 14 + 'px'; tip.style.top = e.clientY - b.top + 14 + 'px';
  });

  // ================= телефон: схема на весь экран, приближение пальцами =================
  // пока пальцы двигаются, рисунок сдвигает transform, а viewBox обновляется реже — так плавно
  (function () {
    var opener = $('sp-open'), closer = $('sp-x'), pinch = $('sp-pinch'), SPARE = .3, BIGGER = 1 + 2 * SPARE;
    var draft = null, W = 1, H = 1, timer = 0, savedY = 0, savedAt = 0, seen = false;
    try { seen = localStorage.getItem('fk-pinch') === '1'; } catch (e) {}
    function cur() { return draft || now; }
    function measure() { var r = map.parentNode.getBoundingClientRect(); W = r.width || 1; H = r.height || 1; ratio = H / W; spare = SPARE; }
    function learnt() { pinch.hidden = true; if (!seen) { seen = true; try { localStorage.setItem('fk-pinch', '1'); } catch (e) {} } }
    function box(z) { var f = frameSize(z.s); return { x: z.cx - f[0] * BIGGER / 2, y: z.cy - f[1] * BIGGER / 2, w: f[0] * BIGGER, unit: W / f[0] }; }
    // показывает кадр z сдвигом рисунка; true — запас вокруг кадра кончился
    function preview(z, smooth) {
      z = clamp(z);
      var a = box(now), b = box(z), k = a.w / b.w, tx = (a.x - b.x) * b.unit, ty = (a.y - b.y) * b.unit;
      map.style.transition = smooth ? 'transform .26s cubic-bezier(.2,.7,.3,1)' : 'none';
      map.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')';
      draft = z; buttons(z); tip.hidden = true;
      var left = tx - SPARE * W, top = ty - SPARE * H;
      return left > -2 || left + k * BIGGER * W < W + 2 || top > -2 || top + k * BIGGER * H < H + 2 || k > 2.2;
    }
    function commit() {
      clearTimeout(timer);
      if (!draft) return;
      var z = draft;
      draft = null; savedAt = Date.now();
      map.style.transition = 'none'; map.style.transform = '';
      show(z); buttons(now);
    }
    function live(z) { if (preview(z, false) && Date.now() - savedAt > 180) commit(); }
    function to(z) { clearTimeout(timer); preview(z, !FK.calm.matches); timer = setTimeout(commit, 280); }
    function drop() { clearTimeout(timer); draft = null; map.style.transition = 'none'; map.style.transform = ''; cancelAnimationFrame(raf); target = null; show(whole()); }
    function setFull(on) {       // блок поднимается выше шапки, страница под ним не листается
      root.classList.toggle('sp-full', on);
      document.documentElement.classList.toggle('fk-spfull', on);
      if (rec) rec.style.zIndex = on ? 79 : 1;
    }
    function open() {
      if (!phone.matches || isFull()) return;
      savedY = scrollY;
      setFull(true); measure(); drop(); unchoose();
      watchWindow();
      pinch.hidden = seen;
      setTimeout(function () { closer.focus({ preventScroll: true }); }, 30);
    }
    function close() {
      if (!isFull()) return;
      setFull(false); ratio = spare = 0; unchoose(); drop();
      scrollTo(0, savedY); opener.focus({ preventScroll: true });
    }
    opener.addEventListener('click', open);
    closer.addEventListener('click', function (e) { e.stopPropagation(); close(); });
    wrap.addEventListener('click', open);
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && isFull() && !(FK.win && FK.win.isOpen())) close(); });
    addEventListener('resize', function () { if (!isFull()) return; if (!phone.matches) close(); else { commit(); measure(); show(now); } });
    document.addEventListener('gesturestart', function (e) { if (isFull() || e.target.closest && e.target.closest('#sp-mapw')) e.preventDefault(); });
    // окно открыто поверх схемы: «Показать на схеме» в нём лишняя; закрылось — снимаем выделение
    var shell = null;
    function watchWindow() {       // блок «Окна» стоит на странице последним, поэтому ищем его при первом открытии схемы
      if (shell || !(shell = document.getElementById('modal'))) return;
      new MutationObserver(function () {
        if (!isFull()) return;
        if (shell.hidden) unchoose(); else shell.querySelectorAll('[data-map]').forEach(function (b) { b.remove(); });
      }).observe(shell, { attributes: true, attributeFilter: ['hidden'] });
    }
    wrap.addEventListener('click', function (e) {
      if (!isFull()) return;
      var b = e.target.closest('[data-z]'), z = cur();
      if (b) {
        learnt();
        if (b.dataset.z === 'reset') to(whole());
        else { var s = limit(z.s * (b.dataset.z === 'in' ? 1.6 : 1 / 1.6)); if (Math.abs(s - z.s) >= .001) to({ s: s, cx: z.cx, cy: z.cy }); }
      }
      if (b || e.target.closest('#sp-map')) { e.stopPropagation(); e.preventDefault(); }     // касания схемы разбираем ниже
    }, true);

    var fingers = {}, start = null, tap = null;
    function list() { return Object.keys(fingers).map(function (id) { return fingers[id]; }); }
    function middle(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; }
    function begin() {
      var f = list(), z = cur(), unit = W / frameSize(z.s)[0], r = map.parentNode.getBoundingClientRect(), ox = r.left + W / 2, oy = r.top + H / 2;
      if (f.length > 1) { var m = middle(f[0], f[1]); start = { d: m.d, s: z.s, px: z.cx + (m.x - ox) / unit, py: z.cy + (m.y - oy) / unit, ox: ox, oy: oy }; }      // px, py — точка плана между пальцами
      else start = f.length ? { x: f[0].x, y: f[0].y, z: z, unit: unit } : null;
    }
    map.addEventListener('pointerdown', function (e) {
      if (!isFull()) return;
      if (!list().length) { moved = false; clearTimeout(timer); if (draft) preview(draft, false); tap = { x: e.clientX, y: e.clientY, t: Date.now() }; } else tap = null;
      fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
      begin();
    });
    map.addEventListener('pointermove', function (e) {
      if (!isFull() || !fingers[e.pointerId] || !start) return;
      fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var f = list();
      if (start.d) {
        if (f.length < 2) return;
        var m = middle(f[0], f[1]), s = limit(start.s * m.d / start.d), unit = W / frameSize(s)[0];
        moved = true; learnt();
        live({ s: s, cx: start.px - (m.x - start.ox) / unit, cy: start.py - (m.y - start.oy) / unit });
      } else {
        var dx = f[0].x - start.x, dy = f[0].y - start.y;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 8) return;
        moved = true;
        live({ s: cur().s, cx: start.z.cx - dx / start.unit, cy: start.z.cy - dy / start.unit });
      }
    });
    function up(e) {
      if (!fingers[e.pointerId]) return;
      delete fingers[e.pointerId];
      if (list().length) { begin(); return; }
      start = null;
      commit();
      if (e.type === 'pointerup' && tap && !moved && Math.abs(e.clientX - tap.x) + Math.abs(e.clientY - tap.y) < 10 && Date.now() - tap.t < 700) {
        var el = document.elementFromPoint(e.clientX, e.clientY), g = el && el.closest('#sp-map [data-cn]'), l = el && el.closest('#sp-map [data-near]');
        if (g) { choose(g.dataset.cn, true); g.focus({ preventScroll: true }); openPlace(g.dataset.cn); } else { unchoose(); if (l) openNear(l.dataset.near); }
      }
      tap = null;
    }
    map.addEventListener('pointerup', up); map.addEventListener('pointercancel', up);
  })();

  // ================= «Показать на схеме» из других блоков: окно поверх, выбранная плитка подсвечена =================
  function openMap(n, back) {
    var r = at(n);
    if (!r || !FK.win) return;
    FK.win.openTop('<div class="mp">' + (back ? '<button type="button" class="m-back" data-close-top>← ' + esc(r.name) + '</button>' : '') +
      '<div class="mp-h"><h3>' + esc(r.name) + '</h3><span>' + FK.text(r.cui) + ' · 4 этаж ТРК «ПИК»</span></div>' +
      '<div class="mp-box"><svg class="fk-plan has-on" viewBox="' + [VIEW.x, VIEW.y, VIEW.w, VIEW.h].join(' ') + '" role="img" aria-label="Схема фудхолла: ' + esc(r.name) + '">' + plan(false, String(n)) + '</svg></div></div>', 'На схеме: ' + r.name, 'wide');
    var box = FK.win.box.querySelector('.mp-box'), svg = box.firstChild;
    fitNames(svg);
    if (svg.clientWidth > box.clientWidth && CELL[n]) box.scrollLeft = (mid(CELL[n])[0] - VIEW.x) / VIEW.w * svg.clientWidth - box.clientWidth / 2;
  }

  var ready = Promise.all([FK.cat(FK.PART.rest), FK.cat(FK.PART.near)]).then(function (a) {
    places = a[0].map(FK.toRest).concat(a[1].map(function (p) { var x = FK.toNear(p); x.near = true; return x; })).filter(function (r) { return r.name && r.n; });
    map.innerHTML = plan(true, '');
    show(whole());
    fitNames(map);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitNames(map); });
    // если рисунок шире экрана — показываем середину
    var scroller = map.parentNode, center = function () { scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2; };
    center(); addEventListener('load', center);
  });
  FK.map = { open: function (n, back) { ready.then(function () { openMap(n, back); }); } };
  document.addEventListener('fk:map', function (e) {
    var d = e.detail || {};
    if (d.n) FK.map.open(d.n, d.from === 'rest' || !!(FK.win && FK.win.isOpen()));
  });

  FK.band(root);
  FK.typo(root.querySelector('.sp-top'));
})();
