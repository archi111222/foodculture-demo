/* uses: core */
(function () {
  var root = FK.start('vb-fkh');
  if (!root) return;
  var html = document.documentElement, menu = root.querySelector('.mnav'), shade = root.querySelector('.mnav-bd'), burger = root.querySelector('.burger');
  var editing = FK.editing(), timer = 0;

  // ---- меню на телефоне ----
  function setOpen(on) {
    clearTimeout(timer);
    if (on) [menu, shade].forEach(function (x) { x.classList.remove('out'); x.hidden = false; });
    else if (!menu.hidden) {
      menu.classList.add('out'); shade.classList.add('out');
      timer = setTimeout(function () { [menu, shade].forEach(function (x) { x.hidden = true; x.classList.remove('out'); }); }, 200);
    }
    document.querySelectorAll('.vb-fkh .burger,[data-burger]').forEach(function (b) { b.setAttribute('aria-expanded', String(on)); });
    burger.setAttribute('aria-label', on ? 'Закрыть меню' : 'Открыть меню');
    root.classList.toggle('nav-open', on);
    html.style.overflow = on ? 'hidden' : '';
  }
  burger.addEventListener('click', function () { setOpen(menu.hidden); });
  shade.addEventListener('click', function () { setOpen(false); });
  document.addEventListener('fk:nav', function (e) { setOpen(!(e.detail && e.detail.open === false)); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setOpen(false); });
  root.addEventListener('click', function (e) {
    var a = e.target.closest('[data-pod-url]');
    if (a) { e.preventDefault(); setOpen(false); FK.emit('fk:open', { kind: 'pod', url: a.getAttribute('data-pod-url') }); }
    else if (e.target.closest('.mnav a')) setOpen(false);
  });

  // ---- шапка появляется, когда первый экран прокручен ----
  var first = true;
  function check() {
    if (editing) return;
    var hero = document.querySelector('.vb-fkhero'), body = hero && (hero.querySelector('.hero') || hero), y = 1e9;
    if (body && body.getBoundingClientRect().height > 300) {
      var rec = hero.closest('.t-rec') || hero, next = rec.nextElementSibling;
      y = next ? next.getBoundingClientRect().top : rec.getBoundingClientRect().bottom;
    } else if (scrollY > innerHeight) y = 0;      // первый экран ещё не нарисован, а страница уже прокручена
    if (first) {                                   // при загрузке — без анимации
      first = false;
      root.classList.add('hd-now');
      requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('hd-now'); }); });
    }
    root.classList.toggle('head-on', y < 120);
  }
  addEventListener('scroll', check, { passive: true });
  addEventListener('resize', check);
  addEventListener('load', check);
  check(); setTimeout(check, 400); setTimeout(check, 1500);

  // якоря останавливаются под шапкой
  html.style.scrollPaddingTop = 'calc(' + (getComputedStyle(root).getPropertyValue('--head-h').trim() || '64px') + ' + 12px)';
  FK.typo(root);
})();
