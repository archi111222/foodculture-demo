/* uses: core, catalog, events */
(function () {
  var root = FK.start('vb-fkwin', 80);      // окна лежат поверх всех блоков, где бы блок ни стоял
  if (!root) return;
  if (FK.framed) root.classList.add('fkwin-in-ed');
  var html = document.documentElement, esc = FK.esc, text = FK.text;
  function $(id) { return root.querySelector('#' + id); }
  function icon(id, cls) { return FK.icon('fkwin-' + id, cls); }
  function link(href, label, cls) { return '<a class="btn' + (cls || '') + '" href="' + esc(href) + '" target="_blank" rel="noopener">' + label + '</a>'; }
  // окно ждёт первое фото, но не дольше 0,35 с
  function afterPhoto(src, go) { var done = false; function run() { if (!done) { done = true; go(); } } load(src).then(run); setTimeout(run, 350); }

  // ================= два слоя: окно и окно поверх него =================
  var CLOSE = '<button type="button" class="x" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>';
  var byKeys = false;      // клавиатура: фокус сразу на крестик; мышь и палец рамку фокуса не зажигают
  document.addEventListener('keydown', function () { byKeys = true; }, true);
  document.addEventListener('pointerdown', function () { byKeys = false; }, true);

  function layer(shell, box, onEmpty) {
    var L = { box: box }, back = null, timer = 0;
    function focus(el) { if (el && el.focus && document.contains(el)) el.focus({ preventScroll: true }); }
    L.isOpen = function () { return !shell.hidden && !shell.classList.contains('fk-out'); };
    L.open = function (content, label, cls) {
      var was = L.isOpen();
      if (!was) back = document.activeElement;
      onEmpty();
      shell.classList.remove('mv-on');
      box.className = 'modal-box ' + (cls || '');
      box.innerHTML = CLOSE + content;
      shell.setAttribute('aria-label', label);
      clearTimeout(timer);
      if (was) { box.classList.remove('fk-swap'); void box.offsetWidth; box.classList.add('fk-swap'); }    // окно уже открыто — меняем только содержимое
      else { shell.classList.remove('fk-out', 'fk-in'); shell.hidden = false; void shell.offsetWidth; shell.classList.add('fk-in'); }
      lock();
      box.scrollTop = 0;
      FK.typo(box);
      box.querySelectorAll('.gm-s img,.mv-p img').forEach(function (i) {        // фото проявляются, когда загрузились
        if (i.complete && i.naturalWidth) return;
        var on = function () { i.classList.remove('fk-ld'); };
        i.classList.add('fk-ld'); i.addEventListener('load', on); i.addEventListener('error', on);
      });
      focus(byKeys ? box.querySelector('.x') : box);
    };
    L.close = function () {
      if (!L.isOpen()) return;
      shell.classList.remove('fk-in'); shell.classList.add('fk-out');
      timer = setTimeout(function () { shell.hidden = true; shell.classList.remove('fk-out'); onEmpty(); shell.classList.remove('mv-on'); box.innerHTML = ''; }, FK.calm.matches ? 0 : 230);
      lock();
      focus(back);
    };
    shell.addEventListener('click', function (e) { if (e.target === shell || e.target.closest('.x,[data-close-top]')) { e.stopPropagation(); L.close(); } });
    return L;
  }
  var low = layer($('modal'), $('modal-box'), parkForm), top = layer($('modal2'), $('modal-box2'), function () {});
  function lock() { html.classList.toggle('fk-lock', low.isOpen() || top.isOpen()); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') (top.isOpen() ? top : low).close(); });

  // ================= фото грузим заранее =================
  var loads = {};
  function load(src) {
    if (!src) return Promise.resolve();
    return loads[src] || (loads[src] = new Promise(function (done) {
      var i = new Image(), t = setTimeout(done, 4000);
      i.decoding = 'async';
      i.onload = i.onerror = function () { clearTimeout(t); (i.decode ? i.decode().catch(function () {}) : Promise.resolve()).then(done); };
      i.src = src;
    }));
  }
  function firstPhoto(r) { return r.gal[0] ? r.gal[0].src : ''; }
  function warm(r) { if (r) [firstPhoto(r), r.hall, r.gal[1] && r.gal[1].src, r.lg].forEach(load); }
  function findRest(id) { return FK.rests().then(function (l) { return l.filter(function (r) { return r.uid === String(id); })[0]; }); }
  // навели или коснулись карточки — грузим её фото
  function intent(e) { var t = e.target.closest && e.target.closest('[data-rest]'); if (t) findRest(t.getAttribute('data-rest')).then(warm); }
  document.addEventListener('pointerover', intent, { passive: true });
  document.addEventListener('touchstart', intent, { passive: true });
  document.addEventListener('focusin', intent);
  // после загрузки страницы — первое фото каждого ресторана по очереди; на медленном интернете не грузим
  (function () {
    var c = navigator.connection || {};
    if (c.saveData || /2g|3g/.test(c.effectiveType || '')) return;
    function all() { FK.rests().then(function (l) { var i = 0; (function next() { if (i < l.length) load(firstPhoto(l[i++])).then(function () { setTimeout(next, 60); }); })(); }); }
    function later() { setTimeout(function () { (window.requestIdleCallback || setTimeout)(all); }, 1500); }
    if (document.readyState === 'complete') later(); else addEventListener('load', later);
  })();

  // ================= ресторан =================
  function slidesOf(r) {
    var s = r.gal.map(function (x) { return { cap: x.alt, src: x.src }; });
    if (s.length) { if (r.hall) s.splice(1, 0, { cap: 'Корнер в зале', src: r.hall }); return s; }
    if (r.soon) return [{ cap: 'Фото скоро появятся', cover: true }];
    // фото ещё нет — подписи из «Что попробовать»
    var d = r.take && r.take.charAt(0) !== '[' ? r.take.split(/,\s*/).map(function (t) { return t.charAt(0).toUpperCase() + t.slice(1); }) : [];
    while (d.length < 3) d.push('Блюдо из меню');
    return d.map(function (t) { return { cap: t, stub: 'Фото блюда' }; }).concat({ cap: 'Корнер', stub: 'Фото корнера' });
  }
  function slideHTML(s, i) {
    var cap = ' data-cap="' + esc(s.cap) + '"';
    if (s.cover) return '<div class="gm-s"' + cap + ' aria-hidden="true"></div>';
    if (s.stub) return '<div class="gm-s"' + cap + '><span class="pic-i" aria-hidden="true"></span><span>' + s.stub + '</span></div>';
    return '<div class="gm-s has-img"' + cap + '><img src="' + s.src + '" alt="' + esc(s.cap) + '"' + (i > 2 ? ' loading="lazy"' : '') + ' decoding="async"></div>';
  }
  function galleryHTML(r) {
    var s = slidesOf(r);
    var logo = r.lg ? '<span class="fd-lg has-img" aria-hidden="true"><img src="' + r.lg + '" alt="" loading="lazy" decoding="async"></span>' : r.soon ? '' : '<span class="fd-lg" aria-hidden="true">Лого</span>';
    return '<div class="gm' + (r.gal.length ? ' has-img' : '') + (s.length < 2 ? ' one' : '') + '" data-gm><div class="gm-track">' + s.map(slideHTML).join('') + '</div>' + logo +
      '<div class="gm-bar"><span class="gm-cap">' + esc(s[0].cap) + '</span><span class="gm-n">1 / ' + s.length + '</span><span class="gm-arr">' +
      '<button type="button" class="arr" data-gm-go="-1" aria-label="Предыдущее фото" disabled>' + icon('i-chev-l') + '</button>' +
      '<button type="button" class="arr" data-gm-go="1" aria-label="Следующее фото">' + icon('i-chev') + '</button></span></div></div>';
  }
  function menuButton(r) {
    if (r.menu.length) return '<button type="button" class="btn fd-mb" data-menu-img="' + r.uid + '">Посмотреть меню' + icon('i-chev') + '</button>';
    if (r.site) return '<a class="btn fd-mb" href="' + esc(r.site) + '" data-site-url="' + esc(r.site) + '" data-site-name="' + esc(r.name) + '">Меню на сайте ' + esc(r.name) + icon('i-chev') + '</a>';
    if (r.soon) return '';
    return '<a class="btn fd-mb" href="#menu" data-pod-url="' + esc(r.pod || FK.PODNOS) + '" data-pod-name="' + esc(r.name) + '">' + icon('i-qr', 'b-qr') + 'Посмотреть всё меню</a>';
  }
  function mapButton(n, cls) { return n && FK.map ? '<button type="button" class="btn' + cls + '" data-map="' + esc(n) + '">Показать на схеме ' + icon('i-chev') + '</button>' : ''; }
  function openRest(r) {
    var menu = menuButton(r), more = FK.restList.filter(function (x) { return x.uid !== r.uid && (x.g === r.g || x.g2 === r.g); });
    low.open('<div class="m-grid">' + galleryHTML(r) +
      '<div class="m-txt"><div class="fd-mh"><div><span class="k">' + text(r.cui) + '</span><h3>' + esc(r.name) + '</h3></div></div>' +
      '<p>' + text(r.about) + '</p>' + (r.note ? '<p class="fd-note">' + esc(r.note) + '</p>' : '') +
      '<div class="fd-mbot"><div class="fd-mcta">' + menu + mapButton(r.n, menu ? ' ghost' : ' fd-mb') + '</div>' +
      (more.length ? '<div class="fd-more"><span>Ещё в разделе «' + esc(r.g) + '»</span>' + more.map(function (x) { return '<button type="button" data-rest="' + x.uid + '">' + esc(x.name) + '</button>'; }).join('') + '</div>' : '') +
      '</div></div></div>', r.name, 'fdm');
    gallery(low.box.querySelector('[data-gm]'));
    if (r.menu.length) load(r.menu[0].src);
  }
  function showRest(id) { findRest(id).then(function (r) { if (!r) return; afterPhoto(firstPhoto(r), function () { openRest(r); }); warm(r); }); }
  function gallery(g) {
    var track = g.querySelector('.gm-track'), n = track.children.length, cap = g.querySelector('.gm-cap'), num = g.querySelector('.gm-n'), arrows = g.querySelectorAll('[data-gm-go]');
    function at(d) { return Math.min(n - 1, Math.max(0, Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) + d)); }
    track.addEventListener('scroll', FK.perFrame(function () {
      var i = at(0);
      cap.textContent = track.children[i].getAttribute('data-cap'); FK.typo(cap);
      num.textContent = (i + 1) + ' / ' + n;
      arrows[0].disabled = i === 0; arrows[1].disabled = i === n - 1;
    }), { passive: true });
    g.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gm-go]');
      if (b) track.scrollTo({ left: at(+b.getAttribute('data-gm-go')) * track.clientWidth, behavior: FK.calm.matches ? 'auto' : 'smooth' });
    });
    setTimeout(function () { g.querySelectorAll('img[loading="lazy"]').forEach(function (i) { i.loading = 'eager'; }); }, 500);
  }

  // ================= меню картинками =================
  var pages = null;      // { r, i, track }
  function openMenu(r) {
    top.open('<div class="mv"><div class="mv-h"><button type="button" class="m-back" data-close-top>← ' + esc(r.name) + '</button>' +
      '<div class="mv-hr"><div class="mv-ti"><h3>Меню</h3><span class="mv-t">' + esc(r.menu[0].alt) + '</span></div>' +
      '<div class="mv-nav"><button type="button" class="mv-a" data-mv="-1" aria-label="Предыдущая страница" disabled>' + icon('i-chev') + '</button><span class="mv-n">1 / ' + r.menu.length + '</span><button type="button" class="mv-a" data-mv="1" aria-label="Следующая страница">' + icon('i-chev') + '</button></div></div></div>' +
      '<div class="mv-tr" tabindex="0" aria-label="Страницы меню">' + r.menu.map(function (p, i) { return '<div class="mv-p"><img src="' + p.src + '" alt="Меню ' + esc(r.name) + ': ' + esc(p.alt) + '" width="1080" height="1920" decoding="async"' + (i ? ' loading="lazy"' : '') + '></div>'; }).join('') + '</div>' +
      '<p class="mv-note">Меню и цены — с сайта ' + esc(r.name) + ', в корнере могут отличаться</p></div>', 'Меню ' + r.name, 'mvb');
    $('modal2').classList.add('mv-on');
    var track = top.box.querySelector('.mv-tr'), t = 0;
    pages = { r: r, i: 0, track: track };
    track.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { setPage(Math.round(track.scrollLeft / track.clientWidth)); }, 60); }, { passive: true });
  }
  function pagesOpen() { return pages && top.box.contains(pages.track); }
  function setPage(i) {
    if (!pagesOpen() || i === pages.i) return;
    var m = pages.r.menu, a = top.box.querySelectorAll('.mv-a');
    pages.i = i;
    top.box.querySelector('.mv-n').textContent = (i + 1) + ' / ' + m.length;
    top.box.querySelector('.mv-t').textContent = m[i].alt;
    a[0].disabled = i === 0; a[1].disabled = i === m.length - 1;
    top.box.scrollTop = 0;
  }
  function turnPage(d) {
    var i = Math.max(0, Math.min(pages.r.menu.length - 1, pages.i + d));
    pages.track.scrollTo({ left: i * pages.track.clientWidth, behavior: 'smooth' });
    setPage(i);
  }
  top.box.addEventListener('keydown', function (e) {
    var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d && pagesOpen()) { e.preventDefault(); turnPage(d); }
  });

  // ================= электронное меню: подсказка про VPN и часы, потом новая вкладка =================
  function minutes(t) { var a = t.split(':'); return a[0] * 60 + (+a[1] || 0); }
  function closedNote(name) {
    var r = FK.restList.filter(function (x) { return x.name === name; })[0], hours = ((r && r.hrs) || '').split(/\s*[–—-]\s*/);
    if (hours.length < 2 || !/\d:\d/.test(hours[0])) hours = ['10:00', '22:00'];
    var d = new Date(), now = (d.getUTCHours() + 3) % 24 * 60 + d.getUTCMinutes();     // Москва — UTC+3 круглый год
    if (now >= minutes(hours[0]) && now < minutes(hours[1])) return '';
    return '<p class="pod-closed"><b>' + (r ? 'Ресторан' : 'Фудхолл') + ' сейчас закрыт.</b> Заказать можно будет ' + (now < minutes(hours[0]) ? 'сегодня' : 'завтра') + ' с\u00a0' + hours[0] + ' по\u00a0Москве — до этого меню не откроется.</p>';
  }
  function openPod(url, name) {
    var closed = closedNote(name);
    top.open('<div class="m-one pod"><h3>' + (name ? 'Меню «' + esc(name) + '»' : 'Меню фудхолла') + '</h3>' +
      '<p>Электронное меню откроется в отдельной вкладке: блюда, цены и заказ прямо к столу.</p>' + closed +
      '<div class="pod-go"><a class="btn' + (closed ? ' is-off' : '') + '" href="' + esc(url || FK.PODNOS) + '" target="_blank" rel="noopener" data-pod-go' + (closed ? ' aria-disabled="true"' : '') + '>Открыть меню ' + icon('i-ext') + '</a>' +
      '<small>Включён VPN? Выключите его — иначе меню не откроется.</small></div></div>', 'Электронное меню', 'podm');
  }
  function openSite(url, name) {
    top.open('<div class="m-one pod"><h3>Меню «' + esc(name) + '»</h3><p>Меню откроется на сайте ' + esc(name) + ' в новой вкладке.</p>' +
      '<div class="pod-go"><a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener" data-pod-go>Открыть сайт ' + icon('i-ext') + '</a></div></div>', 'Меню на сайте', 'podm');
  }
  function podClick(e, a) {
    if (a.classList.contains('is-off')) {          // закрыто: ссылка не срабатывает, подсказка мигает
      var n = top.box.querySelector('.pod-closed');
      e.preventDefault();
      n.classList.remove('flash'); void n.offsetWidth; n.classList.add('flash');
    } else setTimeout(function () { if (top.box.contains(a)) top.close(); }, 600);      // окно закрываем не сразу: на телефоне ссылка должна успеть открыться
  }

  // ================= видео со звуком =================
  function openReel(d) {
    if (!d.src) return;
    low.open('<div class="rb-mod' + (d.wide ? ' wide' : '') + '"><video src="' + esc(d.src) + '"' + (d.poster ? ' poster="' + esc(d.poster) + '"' : '') + ' controls autoplay playsinline style="aspect-ratio:' + (d.wide ? '16/9' : '9/16') + '"></video><p class="rb-cap">' + esc(d.cap || '') + '</p></div>', d.label || d.cap || 'Видео', 'rb-box');
    var v = low.box.querySelector('video');
    v.addEventListener('loadedmetadata', function () { if (v.videoWidth && v.videoHeight) v.style.aspectRatio = v.videoWidth + '/' + v.videoHeight; });
  }

  // ================= место «Рядом»: ищем по надписи на кнопке =================
  function openNear(name) {
    FK.cat(FK.PART.near).then(function (list) {
      var key = FK.nameKey(name), all = list.map(FK.toNear);
      var x = all.filter(function (z) { return FK.nameKey(z.name) === key; })[0] || all.filter(function (z) { return (' ' + FK.nameKey(z.name) + ' ').indexOf(' ' + key + ' ') >= 0; })[0];
      if (!x) return;
      var logo = x.lg ? '<span class="nb-lg"><img src="' + esc(x.lg) + '" alt=""></span>' : '', acts = mapButton(x.n, ' ghost') + (x.link ? link(x.link, 'Сайт', ' ghost') : '');
      low.open((x.img ? '<div class="nb-ph"><img src="' + esc(x.img) + '" alt="' + esc(x.name) + '">' + logo + '</div>' : '') +
        '<div class="m-one nb' + (x.img ? '' : ' no-ph') + '">' + (x.img ? '' : logo) + '<span class="k">' + esc(x.cui) + ' · рядом</span><h3>' + esc(x.name) + '</h3><p>' + esc(x.about) + '</p>' +
        (acts ? '<div class="nb-acts">' + acts + '</div>' : '') + '</div>', x.name, 'podm');
    });
  }

  // ================= правила: текст лежит в «Контенте» этого блока =================
  function openRules() {
    var out = '', title = 'Правила фудхолла';
    function item(li) {
      var b = li.querySelector('b,strong'), t = FK.clean(li.innerHTML), lead = b ? FK.clean(b.innerHTML) : '';
      return '<li>' + (lead && t.indexOf(lead) === 0 ? '<b>' + esc(lead) + '</b> ' + text(t.slice(lead.length).trim()) : text(t)) + '</li>';
    }
    [].forEach.call(document.querySelector('[data-fk-rules]').children, function (x) {
      var tag = x.tagName;
      if (tag === 'H2') title = FK.clean(x.innerHTML);
      else if (tag === 'H3' || tag === 'H4') out += '<h4 class="rl-h">' + esc(FK.clean(x.innerHTML)) + '</h4>';
      else if (tag === 'UL' || tag === 'OL') out += '<ul class="rl-l">' + [].map.call(x.children, item).join('') + '</ul>';
      else if (tag === 'P') out += '<p class="rl-p' + (out ? '' : ' rl-lead') + '">' + text(FK.clean(x.innerHTML)) + '</p>';
    });
    low.open('<div class="m-one rl"><h3>' + esc(title) + '</h3>' + out + '</div>', 'Правила фудхолла', 'podm');
  }

  // ================= событие =================
  function moreText(t) {       // длинный текст сворачиваем по предложению
    if (t.length <= 260) return '<p>' + esc(t) + '</p>';
    var cut = t.slice(0, 200).lastIndexOf('. ');
    if (cut < 80) cut = t.slice(0, 200).lastIndexOf(' ');
    return '<p class="ev-more"><span>' + esc(t.slice(0, cut + 1)) + '</span><span class="ev-rest" hidden> ' + esc(t.slice(cut + 1).trim()) + '</span> <button type="button" class="ev-mb">Читать ещё</button></p>';
  }
  function eventButton(e) {
    if (e.kind === 'vk') return link(e.link || 'https://vk.com/foodculture.rest', 'Написать во ВКонтакте');
    if (e.kind === 'org') return e.link ? link(e.link, 'Регистрация у организатора') : '';
    if (e.kind === 'paid') return e.link ? link(e.link, 'Купить билет' + (e.price ? ' · ' + esc(e.price) : '')) : '';
    return e.entry ? '<a class="btn ghost" href="#route" data-close>Как добраться</a>' : '';
  }
  function row(name, value) { return value ? '<div><span>' + name + '</span><b>' + value + '</b></div>' : ''; }
  function openEvent(id, date, fromCalendar) {
    FK.cat(FK.PART.events).then(function (list) {
      var p = list.filter(function (x) { return String(x.uid) === String(id); })[0];
      if (!p) return;
      var e = FK.toEvent(p), d = FK.date(date) || FK.nextDate(e) || e.date, button = eventButton(e);
      var when = [d ? FK.dayText(d) : '[дата ждём]', e.time, e.rep].filter(Boolean).join(' · ');
      var entry = e.entry.replace(/^\s*вход\s+/i, '').replace(/^./, function (c) { return c.toUpperCase(); }) + (e.age ? ' · ' + e.age : '');
      (fromCalendar ? top : low).open('<div class="m-grid">' +
        (e.img ? '<div class="ph ev-ph ev-img"><img src="' + esc(e.img) + '" alt="' + esc(e.title) + '" decoding="async"></div>'
          : '<div class="ph ev-ph ev-none" aria-hidden="true"><svg class="ev-lg" viewBox="0 0 248.35 30.98"><use href="#fkwin-lg-h"/></svg><span>' + esc(e.type) + '</span></div>') +
        '<div class="m-txt">' + (fromCalendar ? '<button type="button" class="m-back" data-close-top>← Все события ' + FK.MON.of[(d || new Date()).getMonth()] + '</button>' : '') +
        '<span class="k">' + esc([e.type, e.rep, e.kids ? 'детям' : ''].filter(Boolean).join(' · ')) + '</span><h3>' + esc(e.title) + '</h3>' + (e.who ? '<p>' + text(e.who) + '</p>' : '') +
        '<div class="m-meta">' + row('Когда', text(when)) + row('Вход', esc(entry)) + '</div>' +
        (e.text ? moreText(e.text) : '') + (button ? '<div class="m-cta">' + button + '</div>' : '') + '</div></div>', e.title, 'evm');
    });
  }

  // ================= календарь месяца =================
  var inCalendar = [];
  function openCalendar() {
    FK.cat(FK.PART.events).then(function (list) {
      var today = FK.today(), y = today.getFullYear(), m = today.getMonth(), first = new Date(y, m, 1), next = new Date(y, m + 1, 1), days = {};
      inCalendar = FK.toEvents(list);
      var shows = FK.dates(inCalendar, first, next);
      shows.forEach(function (x) { var k = FK.iso(x.d); (days[k] = days[k] || []).push(x); });
      var cells = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(function (w) { return '<span class="cal-wd">' + w + '</span>'; }).join('');
      // сетка с понедельника той недели, где 1-е число, по воскресенье последней
      for (var d = FK.addDays(first, -((first.getDay() + 6) % 7)); d < next || d.getDay() !== 1; d = FK.addDays(d, 1)) {
        var out = d.getMonth() !== m;
        cells += '<div class="cal-d' + (out ? ' out' : '') + (+d === +today ? ' now' : '') + '"><span class="cal-n">' + ('0' + d.getDate()).slice(-2) + '</span>' +
          (out ? [] : days[FK.iso(d)] || []).map(function (x) {
            return '<button type="button" class="cal-e" data-ev="' + x.e.id + '" data-d="' + FK.iso(x.d) + '" data-cal="1"><b>' + esc(x.e.short || x.e.title) + '</b><span>' + esc(x.e.start) + '</span></button>';
          }).join('') + '</div>';
      }
      low.open('<div class="cal-m"><div class="cal-top"><h3>' + FK.MON.is[m] + '</h3><span>' + y + '</span></div><div class="cal-g">' + cells + '</div>' +
        '<p class="cal-sub">' + FK.countText(shows.length) + ' в ' + FK.MON.at[m] + '. Нажмите на событие — откроются подробности.</p><div class="cal-tip" id="cal-tip" hidden></div></div>', 'Все события ' + FK.MON.of[m], 'wide');
    });
  }
  // подсказка при наведении на событие в календаре
  low.box.addEventListener('mouseover', function (ev) {
    var tip = $('cal-tip'), c = ev.target.closest('.cal-e'), e = c && inCalendar.filter(function (z) { return z.id === c.getAttribute('data-ev'); })[0];
    if (!tip) return;
    tip.hidden = !e;
    if (!e) return;
    tip.innerHTML = '<span>' + FK.dayText(FK.date(c.getAttribute('data-d'))) + (e.time ? ' · ' + esc(e.time) : '') + '</span><b>' + esc(e.title) + '</b><span>' + esc(e.type) + (e.who ? ' · ' + esc(e.who) : '') + '</span>';
    FK.typo(tip);
    var b = low.box.getBoundingClientRect(), r = c.getBoundingClientRect(), left = r.left - b.left;
    if (left + 270 > b.width) left = b.width - 280;
    tip.style.left = Math.max(12, left) + 'px';
    tip.style.top = r.bottom - b.top + low.box.scrollTop + 8 + 'px';
  });

  // ================= формы: лежат в «Контенте» блока, на время переезжают в окно =================
  var store = document.querySelector('.fkwin-forms');
  function move(from, to) { while (from.firstChild) to.appendChild(from.firstChild); }
  function formHome(k) { return store && store.querySelector('.fk-fw[data-fkform="' + k + '"]'); }
  function parkForm() { var one = low.box.querySelector('[data-fk-form]'); if (one) move(one, formHome(one.getAttribute('data-fk-form'))); }
  function openForm(k) {
    parkForm();
    var home = formHome(k);
    if (!home) return;
    var h = home.querySelector('h3'), p = home.querySelector('h3+p'), done = home.querySelector('.ok'), form = home.querySelector('form');
    if (done) done.remove();
    low.open('<div class="m-one m-fm" data-fk-form="' + esc(k) + '"></div>', [h, p].filter(Boolean).map(function (x) { return FK.clean(x.textContent); }).join('. ') || 'Заявка', 'fmw');
    var one = low.box.querySelector('.m-one');
    move(home, one);
    form.hidden = false;
    if (window.tildaForm && window.tildaForm.hideErrors) try { window.tildaForm.hideErrors(form); } catch (e) {}
    FK.typo(one);
  }
  // отправляет библиотека форм Тильды, на опубликованной странице; после успеха вместо формы — «Отправлено»
  root.addEventListener('submit', function (e) {
    var b = e.target.querySelector('[type="submit"]');
    e.preventDefault();
    if (window.t_forms__initBtnClick) window.t_forms__initBtnClick({ target: b, srcElement: b, preventDefault: function () {} });
  });
  window.vbFkwinFormOk = function (form) {
    var f = form && form.jquery ? form[0] : form;
    if (!f) return;
    var ok = document.createElement('div');
    ok.className = 'ok';
    ok.innerHTML = '<b>Отправлено</b><span>Спасибо, мы получили сообщение и свяжемся с вами.</span>';
    f.hidden = true;
    try { f.reset(); } catch (e) {}
    f.parentNode.insertBefore(ok, f.nextSibling);
  };

  // ================= нажатия внутри окон =================
  root.addEventListener('click', function (e) {
    var t;
    function hit(sel) { return (t = e.target.closest(sel)); }
    function data(n) { return t.getAttribute('data-' + n); }
    if (hit('.ev-mb')) { t.previousElementSibling.hidden = false; t.remove(); }
    else if (hit('[data-mv]')) { if (pagesOpen()) turnPage(+data('mv')); }
    else if (hit('[data-pod-go]')) podClick(e, t);
    else if (hit('[data-site-url]')) { e.preventDefault(); openSite(data('site-url'), data('site-name')); }
    else if (hit('[data-pod-url]')) { e.preventDefault(); openPod(data('pod-url'), data('pod-name')); }
    else if (hit('[data-menu-img]')) findRest(data('menu-img')).then(function (r) { if (!r) return; afterPhoto(r.menu[0].src, function () { openMenu(r); }); if (r.menu[1]) load(r.menu[1].src); });
    else if (hit('[data-map]')) FK.emit('fk:map', { n: data('map'), from: 'rest' });
    else if (hit('[data-ev]')) { var tip = $('cal-tip'); if (tip) tip.hidden = true; openEvent(data('ev'), data('d'), !!data('cal')); }
    else if (hit('[data-rest]')) showRest(data('rest'));
    else if (hit('[data-close]')) { top.close(); low.close(); }
  });

  // ================= другие блоки открывают окна событием fk:open =================
  document.addEventListener('fk:open', function (e) {
    var d = e.detail || {};
    ({
      pod: function () { openPod(d.url, d.name); },
      rules: openRules,
      rest: function () { showRest(d.id); },
      ev: function () { openEvent(d.id, d.date); },
      cal: openCalendar,
      reel: function () { openReel(d); },
      nb: function () { openNear(d.name); },
      form: function () { openForm(d.form); }
    }[d.kind] || function () {})();
  });
  FK.win = { openTop: top.open, box: top.box, isOpen: low.isOpen };

  // ================= телефон +7 (___) ___-__-__ во всех полях с data-fk-mask =================
  function isPhone(el) { return el.matches && el.matches('input[data-fk-mask]'); }
  function mask(el) {
    var raw = el.value.trim(), d = raw.replace(/\D/g, '');
    if (/^\+7/.test(raw) || d.length >= 11 && /^[78]/.test(d)) d = d.slice(1);
    var v = !d ? '' : '+7 (' + d.slice(0, 3) + (d.length > 3 ? ') ' + d.slice(3, 6) : '') + (d.length > 6 ? '-' + d.slice(6, 8) : '') + (d.length > 8 ? '-' + d.slice(8, 10) : '');
    if (v !== el.value) el.value = v;
  }
  function on(name, fn) { document.addEventListener(name, function (e) { if (isPhone(e.target)) fn(e.target, e); }, true); }
  on('input', function (el, e) { if (!/^delete/.test(e.inputType || '')) mask(el); });
  on('focusin', function (el) { if (!el.value) el.value = '+7 ('; });
  on('focusout', function (el) { if (el.value.replace(/\D/g, '').length <= 1) el.value = ''; else mask(el); });
  on('change', function (el) { if (el.value) mask(el); });
})();
