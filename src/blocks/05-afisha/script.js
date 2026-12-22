/* uses: core, frames, catalog, events */
(function () {
  var root = FK.start('vb-fkaf', 1);
  if (!root) return;
  if (FK.framed) root.style.setProperty('--af-vh', '900px');     // в редакторе высота блока не зависит от экрана
  var VK = 'https://vk.com/foodculture.rest', CHEV = FK.icon('fkaf-i-chev'), TODAY = FK.today(), PAGE = 5;
  var list = root.querySelector('#af-main'), banner = root.querySelector('#af-banw'), filter = root.querySelector('#af-filter');
  var phone = matchMedia('(max-width:760px)');
  var wide = matchMedia('(min-width:861px) and (orientation:landscape),(min-width:1201px)');   // список листается внутри панели высотой в экран
  var events = [], type = 'all', pages = 1, wasWide = null;

  // ---- типы событий: [ключ, один, много, своя вкладка] ----
  var TYPES = [['lect', 'Лекторий', 'Лекторий', 1], ['mk', 'Мастер-класс', 'Мастер-классы', 1], ['club', 'Клуб', 'Клубы', 1], ['meet', 'Знакомства', 'Знакомства', 1],
    ['sport', 'Спорт', 'Спорт', 0], ['party', 'Вечеринка', 'Вечеринки', 1], ['music', 'Концерт', 'Концерты', 0], ['game', 'Игры', 'Игры', 0],
    ['fest', 'Фестиваль', 'Фестивали', 1], ['market', 'Маркет', 'Маркеты', 0], ['kino', 'Кино', 'Кино', 0]];
  function typeOf(label) {
    var l = label.toLowerCase(), t = TYPES.filter(function (x) { return x[1].toLowerCase() === l || x[2].toLowerCase() === l; })[0];
    if (!t && label) TYPES.push(t = ['t-' + l, label, label, 1]);      // новый тип из каталога сразу получает вкладку
    return t || ['', '', '', 0];
  }
  function fits(e, t) { return t === 'all' || (t === 'kids' ? e.kids : e.t[0] === t); }

  // ---- разметка ----
  function cond(e) { return [e.entry, e.kind === 'paid' && e.entry.indexOf(e.price) < 0 ? e.price : '', e.age].filter(Boolean).join(' · '); }
  function rowHTML(x) {
    var e = x.e, paid = e.kind === 'paid' ? FK.esc(cond(e)) : '';
    return '<div role="button" tabindex="0" class="ar' + (paid ? '' : ' noc') + ' nok' + (e.start ? '' : ' notm') + '" data-ev="' + e.id + '" data-d="' + FK.iso(x.d) + '">' +
      '<span class="ar-tm">' + FK.text(e.start) + '</span>' +
      '<span class="ar-m"><span class="ar-t">' + FK.esc(e.title) + '</span>' + (e.who ? '<span class="ar-by">' + FK.text(e.who) + '</span>' : '') + '</span>' +
      (paid ? '<span class="ar-c">' + paid + '</span>' : '') + CHEV + '</div>';
  }
  function dayHTML(d, rows) {
    var diff = Math.round((d - TODAY) / 864e5);
    var label = diff === 0 ? '<i class="now">сегодня</i>' : diff === 1 ? 'завтра' : FK.MON.sh[d.getMonth()] + ', ' + FK.WD[d.getDay()];
    return '<div class="dy' + (diff === 0 ? ' today' : '') + '"><div class="dy-d"><b>' + ('0' + d.getDate()).slice(-2) + '</b><span>' + label + '</span></div><div class="dy-ev">' + rows + '</div></div>';
  }
  function daysHTML(items) {
    var html = '', rows = '';
    items.forEach(function (x, i) {
      var next = items[i + 1];
      rows += rowHTML(x);
      if (!next || +next.d !== +x.d) { html += dayHTML(x.d, rows); rows = ''; }
    });
    return html;
  }
  function range(from, last) {
    var m = FK.MON.of;
    if (last <= from) return from.getDate() + ' ' + m[from.getMonth()];
    return from.getMonth() === last.getMonth() ? from.getDate() + '–' + last.getDate() + ' ' + m[last.getMonth()]
      : from.getDate() + ' ' + m[from.getMonth()] + ' – ' + last.getDate() + ' ' + m[last.getMonth()];
  }
  function span(items) { return items.length ? range(items[0].d, items[items.length - 1].d) : ''; }
  var FRAME = '<svg class="fk-fr af-fr" data-fr="cush" data-r=".14" data-plate="#F8EDD9" data-line="#143020" data-in="10" data-g="7" data-lw="2" aria-hidden="true"></svg>';
  function mainHTML(e) {
    var d = FK.nextDate(e) || e.date, c = cond(e);
    return '<button type="button" class="mev mev-lect mev-key' + (e.art ? ' mev-photo' : '') + '" style="--kbg:' + FK.esc(e.bg) + '" data-ev="' + e.id + '" data-d="' + FK.iso(d) + '"><span class="vt-c">' +
      '<span class="ban-k"><span>Главное событие</span></span>' +
      (e.art ? '<span class="bl-art" aria-hidden="true"><img src="' + FK.esc(e.art) + '" alt="" decoding="async"></span>' : '') +
      '<span class="ban-b"><span class="ban-w">' + FK.esc(e.t[1]) + ' · ' + FK.dayText(d) + (e.time ? ' · ' + FK.esc(e.time) : '') + '</span>' +
      '<span class="ban-t">' + FK.esc(e.title) + '</span>' +
      '<span class="ban-acts"><span class="hbtn">Подробнее' + CHEV + '</span>' + (c ? '<span class="ban-c">' + FK.esc(c) + '</span>' : '') + '</span></span></span>' + FRAME + '</button>';
  }
  function coverHTML() {         // главного события нет — фото фудхолла из «Контента»
    var src = root.querySelector('.af-cover-src');
    return src ? '<div class="mev"><img src="' + FK.esc(src.getAttribute('src')) + '" alt="' + FK.esc(src.alt) + '" decoding="async">' + FRAME + '</div>' : '';
  }

  // ---- список ----
  function render() {
    // показываем до конца последнего месяца, где есть события с датой; повторяющиеся срок не удлиняют
    var last = events.reduce(function (d, e) { return !e.days.length && e.date > d ? e.date : d; }, TODAY);
    var end = new Date(last.getFullYear(), last.getMonth() + 1, 1), all = FK.dates(events, TODAY, end), isWide = wide.matches;
    root.classList.toggle('af-scroll', isWide); wasWide = isWide;

    var tabs = [['all', 'Все']];
    TYPES.forEach(function (t) { if (t[3] && all.some(function (x) { return x.e.t[0] === t[0]; })) tabs.push([t[0], t[2]]); });
    if (all.some(function (x) { return x.e.kids; })) tabs.push(['kids', 'Детям']);
    if (!tabs.some(function (t) { return t[0] === type; })) type = 'all';
    filter.innerHTML = tabs.map(function (t) { return '<button type="button" data-t="' + t[0] + '" aria-pressed="' + (t[0] === type) + '">' + FK.esc(t[1]) + '</button>'; }).join('');
    balance();

    var items = all.filter(function (x) { return fits(x.e, type); });
    var month = FK.MON.of[TODAY.getMonth()], old = list.querySelector('.af-tabs'), left = old ? old.scrollLeft : 0;
    list.innerHTML = isWide ? panelHTML(items, tabs, all, month) : pagesHTML(items, all, month, end);
    FK.typo(list);

    var main = events.map(function (e) { return { e: e, d: e.main && FK.nextDate(e) }; })
      .filter(function (x) { return x.d && x.d >= TODAY && x.d < end; }).sort(function (a, b) { return a.d - b.d; })[0];
    var ban = main ? mainHTML(main.e) : coverHTML();
    banner.classList.remove('sk-on');
    if (banner._was !== ban) { banner._was = ban; banner.innerHTML = ban; FK.typo(banner); FK.frames(banner); }

    if (isWide) { keepTab(list.querySelector('.af-tabs'), left); fitPanel(); panel().addEventListener('scroll', edges, { passive: true }); }
    pinFilter();
  }
  function bodyHTML(items, all) {
    if (items.length) return '<div class="af-rows">' + daysHTML(items) + '</div>';
    return '<p class="af-empty">Событий пока нет.' + (all.length ? '' : ' Следите за анонсами <a href="' + VK + '" target="_blank" rel="noopener">во ВКонтакте</a>') + '</p>';
  }
  // компьютер: вкладки сверху, кнопка календаря снизу, список листается между ними
  function panelHTML(items, tabs, all, month) {
    return '<div class="af-blk rows"><div class="af-ph af-tabs" role="tablist" aria-label="Тип событий">' + tabs.map(function (t) {
      return '<button type="button" role="tab" data-t="' + t[0] + '" aria-selected="' + (t[0] === type) + '">' + FK.esc(t[1]) + '<i>' + all.filter(function (x) { return fits(x.e, t[0]); }).length + '</i></button>';
    }).join('') + '</div>' + bodyHTML(items, all) +
      '<div class="af-endb"><button type="button" class="af-more af-calm" data-cal-open><span class="af-calm-t"><svg class="ico cal" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5.5h14v11H3zM3 9h14M7 3v4M13 3v4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>Все события ' + month + ' в календаре</span>' + CHEV + '</button></div></div>';
  }
  // телефон: по 5 событий, день не разрывается; выбранный тип — сразу весь
  function pagesHTML(items, all, month, end) {
    var cuts = [], n = 0;
    items.forEach(function (x, i) { var next = items[i + 1]; n++; if (!next || n >= PAGE && +next.d !== +x.d) { cuts.push(i + 1); n = 0; } });
    if (type !== 'all') cuts = [items.length];
    var parts = cuts.map(function (c, i) { return items.slice(i ? cuts[i - 1] : 0, c); }), shown = parts.slice(0, pages), next = parts[pages];
    if (!shown.length) shown = [[]];
    return shown.map(function (part, i) {
      return '<div class="af-blk rows">' + (i ? '<div class="af-wk"><b>' + span(part) + '</b><span>' + FK.countText(part.length) + '</span></div>' : '') + bodyHTML(part, all) + '</div>';
    }).join('') +
      (next || !all.length ? '' : '<p class="af-end">' + (type === 'all' ? 'Программа на ' + FK.MON.is[end.getMonth()] + ' появится в начале месяца.' : 'Это всё до конца ' + FK.MON.of[FK.addDays(end, -1).getMonth()] + '.') + '</p>') +
      '<div class="af-btns">' +
      (next ? '<button type="button" class="af-more" id="af-more"><span class="af-more-l"><span>Смотреть дальше</span><span class="af-more-r">' + span(next) + ' · ' + FK.countText(next.length) + '</span></span>' + FK.icon('fkaf-i-chev', 'ico af-more-i') + '</button>' : '') +
      (pages > 1 ? '<button type="button" class="af-less" id="af-less">Свернуть список' + CHEV + '</button>' : '') +
      '<button type="button" class="af-calb" data-cal-open>Все события ' + month + CHEV + '</button></div>';
  }
  // вкладки не уезжают после перерисовки, выбранная видна целиком
  function keepTab(t, left) {
    var on = t.querySelector('[aria-selected="true"]'), a = on.offsetLeft - t.offsetLeft, b = a + on.offsetWidth;
    t.scrollLeft = left;
    if (a < t.scrollLeft + 8) t.scrollLeft = Math.max(0, a - 24);
    else if (b > t.scrollLeft + t.clientWidth - 8) t.scrollLeft = b - t.clientWidth + 24;
    function fade() {
      t.classList.toggle('ov', t.scrollWidth > t.clientWidth + 1);
      t.classList.toggle('at-s', t.scrollLeft <= 2);
      t.classList.toggle('at-e', t.scrollLeft + t.clientWidth >= t.scrollWidth - 2);
    }
    fade(); t.addEventListener('scroll', fade, { passive: true });
  }

  // ---- компьютер: панель высотой в экран ----
  var peek = 0, touchH = { w: 0, h: 0 }, nudging = false, nudged = false;
  function panel() { return list.querySelector('.af-blk.rows'); }
  function headH() { return parseFloat(getComputedStyle(root).getPropertyValue('--head-h')) || 64; }
  // на планшете высоту берём один раз: строка браузера прячется и меняет её на ходу
  function screenH() {
    if (FK.framed) return 900;
    if (!matchMedia('(pointer:coarse)').matches) return innerHeight;
    if (innerWidth !== touchH.w) touchH = { w: innerWidth, h: innerHeight };
    return touchH.h;
  }
  function fitPanel() {
    var top = root.querySelector('.afg').getBoundingClientRect().top - root.querySelector('.af-top').getBoundingClientRect().top;
    var h = Math.min(880, Math.max(460, screenH() - headH() - top - 24)), p = panel(), was = parseFloat(root.style.getPropertyValue('--afh')) || 0;
    if (Math.abs(was - h) > 2) peek = 0;
    root.style.setProperty('--afh', h + 'px');
    // нижний край режет строку пополам — видно, что список листается
    if (type === 'all' || !peek) {
      var y0 = p.getBoundingClientRect().top - p.scrollTop, foot = p.querySelector('.af-endb').offsetHeight, best = 0;
      p.querySelectorAll('.ar').forEach(function (r) { var b = r.getBoundingClientRect(), cut = b.top - y0 + b.height * .48 + foot; if (cut <= h && cut > best) best = cut; });
      if (type === 'all' && p.scrollHeight > h + 2 && best) peek = Math.round(best);
      else if (!peek) peek = Math.round(h);
    }
    root.style.setProperty('--afpk', Math.min(peek, h) + 'px');
    edges();
  }
  function edges() {
    var p = panel();
    p.classList.toggle('at-end', p.scrollTop + p.clientHeight >= p.scrollHeight - 4);
    if (!nudging) p.classList.toggle('scrolled', p.scrollTop > 2);
    p.classList.toggle('noscroll', p.scrollHeight <= p.clientHeight + 2);
  }
  // один раз список сам чуть прокручивается и возвращается — подсказка
  function nudge() {
    var p = panel();
    if (nudged || FK.calm.matches || !p || !root.classList.contains('af-scroll') || p.scrollTop > 2 || p.scrollHeight <= p.clientHeight + 40) return;
    var dist = Math.min(150, p.scrollHeight - p.clientHeight), stop = false, t0 = null;
    function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
    function step(now) {
      if (t0 === null) t0 = now;
      var t = now - t0;
      if (stop || t >= 1900) {
        nudging = false;
        if (stop) p.classList.remove('nudge'); else { p.scrollTop = 0; setTimeout(function () { p.classList.remove('nudge'); }, 600); }
        edges(); return;
      }
      p.scrollTop = dist * (t < 750 ? ease(t / 750) : t < 1150 ? 1 : 1 - ease((t - 1150) / 750));
      requestAnimationFrame(step);
    }
    nudged = nudging = true;
    p.classList.add('nudge');
    ['wheel', 'touchstart', 'mousedown', 'keydown'].forEach(function (n) { p.addEventListener(n, function () { stop = true; }, { once: true, passive: true }); });
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var soon = 0;
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1];
      clearTimeout(soon);
      if (e.isIntersecting && e.intersectionRatio >= .6) soon = setTimeout(nudge, 650);
    }, { threshold: [0, .6, 1] }).observe(list);
  }

  // ---- телефон: фильтр разложен по рядам похожей ширины, каждый ряд заполнен ----
  function balance() {
    var btns = [].slice.call(filter.querySelectorAll('button')), n = btns.length, gap = 4, best = null;
    btns.forEach(function (b) { filter.appendChild(b); });                       // собираем кнопки обратно в один список
    filter.querySelectorAll('.af-fr').forEach(function (r) { r.remove(); });
    filter.classList.remove('bal');
    if (!phone.matches || !n) return;
    filter.classList.add('meas');
    var cs = getComputedStyle(filter), room = filter.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 1;
    var w = btns.map(function (b) { return b.getBoundingClientRect().width; });
    filter.classList.remove('meas');
    // перебираем все способы разбить кнопки на ряды: бит = перенос перед кнопкой
    for (var m = 0; m < 1 << (n - 1); m++) {
      var rows = [w[0]];
      for (var i = 1; i < n; i++) if (m & (1 << (i - 1))) rows.push(w[i]); else rows[rows.length - 1] += gap + w[i];
      var max = Math.max.apply(null, rows), score = rows.length * 1e5 + max - Math.min.apply(null, rows);
      if (max <= room && (!best || score < best.score)) best = { score: score, m: m };
    }
    if (!best) return;
    var row;
    btns.forEach(function (b, k) {
      if (!k || best.m & (1 << (k - 1))) { row = document.createElement('div'); row.className = 'af-fr'; filter.appendChild(row); }
      row.appendChild(b);
    });
    filter.classList.add('bal');
  }
  // и прилипает под шапкой, шапка при этом уезжает (html.fk-hdup)
  var mark = document.createElement('div');
  mark.className = 'fd-sent'; mark.setAttribute('aria-hidden', 'true');
  filter.parentNode.insertBefore(mark, filter);
  function pinFilter() {
    var on = phone.matches && !root.classList.contains('af-scroll') && mark.getBoundingClientRect().top < headH() && list.getBoundingClientRect().bottom > filter.offsetHeight + 24;
    filter.classList.toggle('stuck', on);
    root.classList.toggle('af-up', on);
    document.documentElement.classList.toggle('fk-hdup', on);
  }
  addEventListener('scroll', FK.perFrame(pinFilter), { passive: true });

  // ---- нажатия ----
  var switching = 0;
  function setType(t) {
    type = t; pages = 1;
    root.classList.add('af-tsw');
    render();
    clearTimeout(switching);
    switching = setTimeout(function () { root.classList.remove('af-tsw'); }, 450);
  }
  filter.addEventListener('click', function (e) {
    var b = e.target.closest('button'), stuck = filter.classList.contains('stuck');
    if (!b) return;
    setType(b.getAttribute('data-t'));
    if (stuck) FK.jump(mark.getBoundingClientRect().top + scrollY + 8);
  });
  root.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('.af-tabs [data-t]'))) { if (t.getAttribute('data-t') !== type) setType(t.getAttribute('data-t')); }
    else if (e.target.closest('#af-more')) { pages++; render(); }
    else if (e.target.closest('#af-less')) {           // кнопки остаются под пальцем
      var y = list.querySelector('.af-btns').getBoundingClientRect().top;
      pages = 1; render();
      FK.jump(scrollY + list.querySelector('.af-btns').getBoundingClientRect().top - y);
      var more = list.querySelector('#af-more');
      if (more) more.focus({ preventScroll: true });
    }
    else if (e.target.closest('[data-cal-open]')) FK.emit('fk:open', { kind: 'cal' });
    else if ((t = e.target.closest('[data-ev]'))) FK.emit('fk:open', { kind: 'ev', id: t.getAttribute('data-ev'), date: t.getAttribute('data-d') });
  });
  root.addEventListener('keydown', function (e) {
    var r = e.target.closest('.ar[data-ev]');
    if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); r.click(); }
  });
  document.addEventListener('fk:af-type', function (e) {   // тип выбран ссылкой в другом блоке
    if (!e.detail || !e.detail.type) return;
    type = e.detail.type; pages = 1;
    if (events.length) render();
  });
  FK.onResize(function () {
    if (!events.length) return;
    if (wide.matches !== wasWide) render();
    else { if (wasWide) fitPanel(); balance(); }
    pinFilter();
  });

  // ---- компьютер: картинка события едет за курсором ----
  (function () {
    var mouse = matchMedia('(hover:hover) and (pointer:fine) and (min-width:1024px)'), box = null, row = null, x = 0, y = 0;
    function place() {
      if (!row) return;
      var w = box.offsetWidth, h = box.offsetHeight, left = x + 28 + w > innerWidth - 12 ? x - 28 - w : x + 28;
      box.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(Math.max(12, Math.min(innerHeight - h - 12, y - h / 2))) + 'px)';
    }
    function art(r) { var e = r && events.filter(function (z) { return z.id === r.getAttribute('data-ev'); })[0]; return e ? e.art : ''; }
    function hide() { row = null; if (box) box.classList.remove('on'); }
    root.addEventListener('pointerover', function (e) {
      if (!mouse.matches || e.pointerType === 'touch') return;
      var r = e.target.closest('.ar[data-ev]'), src = art(r);
      if (!r || r === row) return;
      if (!src) { hide(); return; }
      if (!box) {
        box = document.createElement('div');
        box.className = 'fk-afpv'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<img alt="" decoding="async">';
        document.body.appendChild(box);
      }
      var img = box.firstChild;
      if (img.getAttribute('src') !== src) { box.classList.remove('ld'); img.onload = function () { box.classList.add('ld'); }; img.src = src; }
      row = r; x = e.clientX; y = e.clientY;
      place(); box.classList.add('on');
    });
    var follow = FK.perFrame(place);
    root.addEventListener('pointermove', function (e) { if (row) { x = e.clientX; y = e.clientY; follow(); } });
    root.addEventListener('pointerout', function (e) {
      var to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.ar[data-ev]');
      if (row && to !== row && !art(to)) hide();
    });
    addEventListener('scroll', hide, { passive: true });
    root.addEventListener('scroll', hide, true);
    root.addEventListener('click', hide);
    document.addEventListener('fk:open', hide);
  })();

  FK.typo(root);
  FK.catLive(FK.PART.events, function (products) {
    if (!events.length) { root.classList.add('af-in'); setTimeout(function () { root.classList.remove('af-in'); }, 600); }
    events = FK.toEvents(products);
    events.forEach(function (e) { e.t = typeOf(e.type); });
    render();
  });
})();
