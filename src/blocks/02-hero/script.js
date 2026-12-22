/* uses: core, frames, catalog, events */
(function () {
  var root = FK.start('vb-fkhero');
  if (!root) return;
  var hero = root.querySelector('.hero'), sl = root.querySelector('.sl'), nav = sl.querySelector('.hnav'), editing = FK.editing();
  function afterLoad(fn, ms) {
    if (document.readyState === 'complete') setTimeout(fn, ms);
    else addEventListener('load', function () { setTimeout(fn, ms); });
  }
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }

  // ---- слайды и карточки стоят в «Контенте» отдельными секциями, скрипт ставит их на место ----
  var slides = [].slice.call(document.querySelectorAll('[data-fk-slide]')), later = [];
  // на телефоне и планшете видео грузится после страницы
  var lazyVideo = !editing && matchMedia('(max-width:1023px),(hover:none)').matches, videoOn = !lazyVideo;
  slides.forEach(function (s, i) {
    sl.insertBefore(s, nav);
    var img = s.querySelector('.sl-photo'), a = s.querySelector('.sl-video'), src = img && img.getAttribute('src'), href = a && a.getAttribute('href');
    if (src && i === 0) s.style.setProperty('--img', 'url("' + src + '")');
    else if (src) later.push([s, src]);
    if (/^https?:\/\//.test(href || '')) {
      var v = document.createElement('video');
      v.className = 'sl-vid'; v.src = href; if (src) v.poster = src;
      v.muted = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.loop = true; v.preload = lazyVideo ? 'none' : 'auto';
      s.insertBefore(v, s.firstChild); s.classList.add('has-vid');
    }
    s.setAttribute('aria-roledescription', 'слайд');
    s.setAttribute('aria-label', (i + 1) + ' из ' + slides.length);
  });
  var cards = document.querySelector('[data-fk-col]');
  if (cards) hero.appendChild(cards);

  // ---- карусель ----
  var ctrl = sl.querySelector('.sl-ctrl'), num = ctrl.querySelector('.sl-num'), cur = 0;
  ctrl.querySelector('.bars').innerHTML = slides.map(function () { return '<i></i>'; }).join('');
  var bars = [].slice.call(ctrl.querySelectorAll('.bars i'));
  function go(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) {
      var on = k === cur, v = s.querySelector('video');
      s.classList.toggle('on', on);
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
      if (!v) return;
      if (on && !FK.calm.matches && videoOn) { try { v.currentTime = 0; } catch (e) {} play(v); } else v.pause();
    });
    bars.forEach(function (b, k) { b.classList.remove('on'); b.classList.toggle('done', k < cur); });
    void sl.offsetWidth;                            // полоска начинает заполняться заново
    if (bars[cur]) bars[cur].classList.add('on');
    num.innerHTML = '0' + (cur + 1) + ' <span>/ 0' + slides.length + '</span>';
  }
  bars.forEach(function (b) { b.addEventListener('animationend', function () { if (b.classList.contains('on') && !editing) go(cur + 1); }); });
  go(0);
  afterLoad(function () { later.forEach(function (x) { x[0].style.setProperty('--img', 'url("' + x[1] + '")'); }); }, 300);
  if (lazyVideo) afterLoad(function () {
    if ((navigator.connection || {}).saveData) return;
    videoOn = true;
    var v = slides[cur] && slides[cur].querySelector('video');
    if (v && !FK.calm.matches) { v.preload = 'auto'; play(v); }
  }, 1200);

  // на телефоне полоски стоят под слайдом
  var phone = matchMedia('(max-width:760px)');
  function placeCtrl() { if (phone.matches) hero.insertBefore(ctrl, sl.nextSibling); else sl.appendChild(ctrl); }
  placeCtrl();
  if (phone.addEventListener) phone.addEventListener('change', placeCtrl); else phone.addListener(placeCtrl);

  // палец: тап по краю или смахивание
  var from = null;
  sl.addEventListener('touchstart', function (e) { from = e.touches[0]; from = { x: from.clientX, y: from.clientY }; }, { passive: true });
  sl.addEventListener('touchend', function (e) {
    if (!from) return;
    var t = e.changedTouches[0], dx = t.clientX - from.x, dy = t.clientY - from.y, box = sl.getBoundingClientRect();
    from = null;
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) { if (!e.target.closest('a,button,.hnav')) go(cur + (t.clientX < box.left + box.width / 2 ? -1 : 1)); }
    else if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  root.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-sl]'))) go(cur + +t.getAttribute('data-sl'));
    else if ((t = e.target.closest('.bars i'))) go(bars.indexOf(t));
    else if (e.target.closest('[data-burger]')) FK.emit('fk:nav', { open: true });
    else if ((t = e.target.closest('[data-pod-url]'))) { e.preventDefault(); FK.emit('fk:open', { kind: 'pod', url: t.getAttribute('data-pod-url') }); }
    else if ((t = e.target.closest('[data-ev]'))) FK.emit('fk:open', { kind: 'ev', id: t.getAttribute('data-ev'), date: t.getAttribute('data-d') });
    else if ((t = e.target.closest('[data-af-type]'))) FK.emit('fk:af-type', { type: t.getAttribute('data-af-type') });
  });

  // ---- бегущая строка логотипов: стартует, когда все загрузились, скорость не зависит от их числа ----
  var logos = root.querySelector('.logos-in');
  if (logos) {
    var speed = function () { var w = logos.scrollWidth / 2; if (w) logos.style.animationDuration = Math.round(w / 32) + 's'; };
    var start = function () { speed(); logos.classList.add('lg-go'); };
    var wait = [].filter.call(logos.querySelectorAll('img'), function (i) { return !i.complete; }), left = wait.length;
    var ready = function () { if (--left <= 0) start(); };
    wait.forEach(function (i) { i.addEventListener('load', ready); i.addEventListener('error', ready); });
    if (!left) start();
    setTimeout(start, 2500);
    setTimeout(speed, 800); addEventListener('load', speed);
  }

  // ---- на широком экране первый экран закреплён, страница наезжает на него ----
  var rec = root.closest('.t-rec');
  if (rec && !editing) {
    rec.classList.add('vb-fkhero-rec');
    var pin = function () { rec.style.top = Math.min(0, innerHeight - rec.offsetHeight) + 'px'; };
    addEventListener('resize', pin); addEventListener('load', pin); pin();
  }

  FK.frames(root); FK.typo(root);

  // ---- «Ближайшие события»: три первых из каталога ----
  var list = root.querySelector('.c-ev ul');
  FK.catLive(FK.PART.events, function (products) {
    var now = FK.today();
    list.innerHTML = FK.toEvents(products).map(function (e) { return { e: e, d: FK.nextDate(e) }; })
      .filter(function (x) { return x.d && x.d >= now; })
      .sort(function (a, b) { return a.d - b.d || a.e.time.localeCompare(b.e.time); }).slice(0, 3)
      .map(function (x) {
        var time = (/\d{1,2}:\d{2}/.exec(x.e.time) || [''])[0], type = FK.esc(x.e.type);
        return '<li><button type="button" data-ev="' + x.e.id + '" data-d="' + FK.iso(x.d) + '"><span class="d"><b>' + x.d.getDate() + '</b>' +
          FK.MON.sh[x.d.getMonth()] + ', ' + FK.WD[x.d.getDay()] + '</span><span class="i"><span class="t">' + FK.esc(x.e.title) + '</span><span class="m">' +
          [type, time].filter(Boolean).join(' · ') + '</span></span>' + FK.icon('fkhero-i-chev', 'ico ev-go') + '</button></li>';
      }).join('');
    list.classList.add('ld');
    FK.typo(list);
  });
})();
