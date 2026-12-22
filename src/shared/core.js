/* core — общее для всех блоков: запуск блока, события, текст, прокрутка */
(function () {
  var FK = window.FK = window.FK || {};
  if (FK.core) return;
  FK.core = 1;

  var html = document.documentElement;
  FK.calm = matchMedia('(prefers-reduced-motion: reduce)');          // гость просит меньше движения
  FK.framed = window.self !== window.top;                            // редактор Тильды показывает блок в iframe
  FK.locked = function () { return html.classList.contains('fk-lock'); };   // открыто окно
  FK.editing = function () { return !!document.querySelector('#allrecords[data-tilda-mode="edit"]'); };

  // блоки говорят друг с другом событиями: fk:open, fk:map, fk:nav, fk:af-type
  FK.emit = function (name, detail) { document.dispatchEvent(new CustomEvent(name, { detail: detail })); };

  // корень блока. layer — слой записи Тильды: 1 лежит поверх закреплённого первого экрана, 0 — не трогать
  FK.start = function (id, layer) {
    var root = document.getElementById(id);
    if (!root || root._fk) return null;
    root._fk = 1;
    var rec = root.closest('.t-rec');
    if (rec && layer) { rec.style.position = 'relative'; rec.style.zIndex = layer; }
    // ссылка «#» — адреса ещё нет: ничего не делает, пока в «Контенте» не впишут настоящий
    root.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (a && a.getAttribute('href').trim() === '#') { e.preventDefault(); a.blur(); }
    });
    return root;
  };

  // текст из каталога: без тегов и лишних пробелов
  FK.clean = function (v) {
    var d = document.createElement('div');
    d.innerHTML = String(v || '').replace(/<br\s*\/?>/gi, ' ');
    return d.textContent.replace(/\s+/g, ' ').trim();
  };
  FK.esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  };
  // «[ждём текст]» в квадратных скобках — заглушка
  FK.text = function (s) { return FK.esc(s).replace(/\[([^\]]+)\]/g, '<span class="wait-txt">[$1]</span>'); };
  FK.icon = function (id, cls) { return '<svg class="' + (cls || 'ico') + '" aria-hidden="true"><use href="#' + id + '"/></svg>'; };

  // короткие слова не остаются в конце строки
  var SHORT = /(^|[\s(«])(в|во|и|с|со|к|ко|у|о|об|а|на|по|за|из|от|до|не|ни|для|при|без|над|под|про|или|но|да|же|ли|что|как|это|его|её|их|мы|вы|он|она|они|№) /gi;
  FK.typo = function (root) {
    if (!root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (n.parentNode && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) continue;
      var v = n.nodeValue, t = v.replace(SHORT, '$1$2\u00a0').replace(SHORT, '$1$2\u00a0').replace(/ (—|–)/g, '\u00a0$1');
      if (t !== v) n.nodeValue = t;
    }
  };

  // после изменения размера окна, когда гость перестал тянуть
  FK.onResize = function (fn, ms) {
    var t = 0;
    addEventListener('resize', function () { clearTimeout(t); t = setTimeout(fn, ms || 100); });
  };
  // не чаще одного раза за кадр
  FK.perFrame = function (fn) {
    var id = 0;
    return function () { if (!id) id = requestAnimationFrame(function () { id = 0; fn(); }); };
  };
  // мгновенная прокрутка, даже когда на странице включена плавная
  FK.jump = function (y) {
    var was = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto'; scrollTo(0, y); html.style.scrollBehavior = was;
  };
})();
