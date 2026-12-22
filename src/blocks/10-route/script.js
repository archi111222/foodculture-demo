/* uses: core */
(function () {
  var root = FK.start('vb-fkrt', 1);
  if (!root) return;
  FK.typo(root);

  // рисованная карта: кадр и размер подписей подстраиваются под ширину блока
  var box = root.querySelector('.rd-map'), svg = box && box.querySelector('svg.rdm');
  if (!svg) return;
  var labels = [].slice.call(svg.querySelectorAll('.k')), pin = svg.querySelector('.m-pin');
  function fit() {
    var W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    var s = Math.min(.7, Math.max(Math.min(.5, W / 732), W / 1120)), w = W / s, h = H / s;
    var cx = 537 + 153 * Math.min(1, Math.max(0, (w - 732) / 388)), cy = 445;
    svg.setAttribute('viewBox', [cx - w / 2, cy - h / 2, w, h].map(function (n) { return n.toFixed(1); }).join(' '));
    labels.forEach(function (g) { g.setAttribute('transform', 'translate(' + g.dataset.x + ' ' + g.dataset.y + ') rotate(' + g.dataset.r + ') scale(' + (1 / s).toFixed(4) + ')'); });
  }
  // плашка под названием — по ширине текста
  function plate() { try { pin.querySelector('.m-pr').setAttribute('width', (pin.querySelector('.m-px').getComputedTextLength() + 28).toFixed(1)); } catch (e) {} }
  fit(); plate();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(box); else addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(plate);
})();
