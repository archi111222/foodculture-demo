/* uses: core */
(function () {
  var root = FK.start('vb-fkck');
  if (!root) return;
  var box = root.querySelector('.ck');
  if (FK.framed) { root.classList.add('ck-ed'); box.hidden = false; return; }      // в редакторе плашка стоит на месте, чтобы править текст

  // номер счётчика Яндекс Метрики — в атрибуте data-ym этого блока; пусто — ничего не грузится
  var YM = (root.getAttribute('data-ym') || '').replace(/\D/g, ''), KEY = 'fk-consent', VER = 3, loaded = false;      // VER меняем, когда меняется текст согласия: плашка покажется всем заново
  function read() { try { var v = JSON.parse(localStorage.getItem(KEY)); return v && v.v === VER ? v : null; } catch (e) { return null; } }
  function write(yes) { try { localStorage.setItem(KEY, JSON.stringify({ v: VER, analytics: yes, t: new Date().toISOString() })); } catch (e) {} }
  function counter() {
    if (loaded || !YM) return;
    loaded = true;
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = +new Date();
    var s = document.createElement('script');
    s.async = true; s.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.appendChild(s);
    window.ym(+YM, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  }
  // отказ после согласия: убираем cookie счётчика на этом домене
  function forget() {
    var host = location.hostname.split('.'), domains = [''];
    for (var i = 0; i < host.length - 1; i++) domains.push('; domain=.' + host.slice(i).join('.'));
    ['_ym_uid', '_ym_d', '_ym_isad', '_ym_visorc', '_ym_hostIndex', 'yabs-sid', '_ym_metrika_enabled'].forEach(function (n) {
      domains.forEach(function (d) { document.cookie = n + '=; Max-Age=0; path=/' + d; });
    });
  }
  function apply(yes) { window.fkConsent = { analytics: yes }; FK.emit('fk:consent', window.fkConsent); if (yes) counter(); }
  function show() { box.hidden = false; requestAnimationFrame(function () { box.classList.add('on'); }); }
  function hide() { box.classList.remove('on'); setTimeout(function () { box.hidden = true; }, 250); }

  var saved = read();
  apply(!!(saved && saved.analytics));
  if (!saved) setTimeout(show, 900);
  box.addEventListener('click', function (e) {
    var b = e.target.closest('[data-ck]'), was = read();
    if (!b) return;
    var yes = b.getAttribute('data-ck') === '1';
    write(yes); hide();
    if (!yes && was && was.analytics) { forget(); setTimeout(function () { location.reload(); }, 300); }
    else apply(yes);
  });
  // «Настройки cookie» в любом месте страницы открывают плашку снова
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-fk-cookie]')) return;
    e.preventDefault(); show(); box.querySelector('.ck-ok').focus({ preventScroll: true });
  });
})();
