/* frames — фигурные рамки <svg class="fk-fr">: подушка (cush, cushb — только низ, cusht — только верх) и книга (book) */
(function () {
  var FK = window.FK;
  if (FK.framesV2) return;
  FK.framesV2 = 1;

  // точки контура W×H; g — отступ внутрь, r — доля радиуса от меньшей стороны
  function outline(type, W, H, g, r) {
    var P = [], step = 2, x, top, bottom;
    if (type === 'book') {
      var R = .68 * W, T = H - (R - Math.sqrt(R * R - W * W / 4));
      top = function (x) {
        var v = 1e9;
        [0, W].forEach(function (c) { var q = R + g, dx = x - c; if (Math.abs(dx) < q) v = Math.min(v, R - Math.sqrt(q * q - dx * dx)); });
        return Math.max(-g, v);
      };
      bottom = function (x) {
        var v = H + g;
        [0, W].forEach(function (c) { var q = R - g, dx = x - c; if (Math.abs(dx) < q) v = Math.min(v, R + T - Math.sqrt(q * q - dx * dx)); });
        return v;
      };
    } else {
      var q = (r || .22) * Math.min(W, H) - g;
      var corner = function (x) {
        var v = -g;
        [0, W].forEach(function (c) { var dx = x - c; if (Math.abs(dx) < q) v = Math.max(v, Math.sqrt(q * q - dx * dx)); });
        return v;
      };
      top = function (x) { return type === 'cushb' ? -g : corner(x); };
      bottom = function (x) { return type === 'cusht' ? H + g : H - corner(x); };
    }
    for (x = -g; x < W + g; x += step) P.push([x, top(x)]);
    P.push([W + g, top(W + g)]);
    for (x = W + g; x > -g; x -= step) P.push([x, bottom(x)]);
    P.push([-g, bottom(-g)]);
    return P;
  }
  function path(P, m) { return 'M' + P.map(function (p) { return (p[0] + m).toFixed(1) + ' ' + (p[1] + m).toFixed(1); }).join('L') + 'Z'; }

  function draw(svg) {
    var box = svg.parentElement, BW = box.clientWidth, BH = box.clientHeight;
    if (!BW || !BH) return;
    var d = svg.dataset, m = +(d.in || 0), W = BW - 2 * m, H = BH - 2 * m, plate = d.plate || 'none';
    var r = +d.rp ? d.rp / Math.min(W, H) : +(d.r || 0);
    svg.setAttribute('viewBox', '0 0 ' + BW + ' ' + BH);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.innerHTML =
      (plate !== 'none' ? '<path fill-rule="evenodd" fill="' + plate + '" d="M0 0H' + BW + 'V' + BH + 'H0Z' + path(outline(d.fr, W, H, 0, r), m) + '"/>' : '') +
      (d.line ? '<path fill="none" stroke="' + d.line + '" stroke-width="' + (d.lw || 2) + '" stroke-linejoin="round" d="' + path(outline(d.fr, W, H, +(d.g || 7), r), m) + '"/>' : '');
  }
  var watch = window.ResizeObserver && new ResizeObserver(function (list) {
    list.forEach(function (e) { e.target.querySelectorAll(':scope > svg.fk-fr').forEach(draw); });
  });
  FK.frames = function (root) {
    root.querySelectorAll('svg.fk-fr').forEach(function (svg) {
      draw(svg);
      if (watch && !svg._w) { svg._w = 1; watch.observe(svg.parentElement); }
    });
  };

  // рамка секции во всю ширину: радиус углов — 0,09 от видеополосы, есть она на странице или нет
  FK.band = function (root) {
    function radius() {
      var v = document.getElementById('vband');
      if (v && v.offsetHeight) return .09 * Math.min(v.offsetWidth, v.offsetHeight);
      var h = matchMedia('(max-width:640px)').matches ? Math.min(560, Math.max(320, .64 * innerHeight)) : Math.min(960, Math.max(420, .86 * innerHeight));
      return .09 * Math.min(document.documentElement.clientWidth, h);
    }
    function redraw() {
      var r = radius().toFixed(1);
      root.style.setProperty('--fr-r', r + 'px');
      root.querySelectorAll('svg.fk-fr[data-rp]').forEach(function (s) { s.setAttribute('data-rp', r); });
      FK.frames(root);
    }
    redraw(); FK.onResize(redraw); addEventListener('load', redraw);
  };
})();
