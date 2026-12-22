/* uses: core */
(function () {
  var root = FK.start('vb-fkft', 1);
  if (!root) return;
  root.addEventListener('click', function (e) {
    var t;
    if (e.target.closest('[data-rules]')) { e.preventDefault(); FK.emit('fk:open', { kind: 'rules' }); }
    else if ((t = e.target.closest('[data-pod]'))) { e.preventDefault(); FK.emit('fk:open', { kind: 'pod', url: t.getAttribute('data-pod-url') }); }
  });
  // пока подвал на экране, шапка прячется (шапка смотрит на html.fk-ftvis)
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
    var e = es[es.length - 1];
    document.documentElement.classList.toggle('fk-ftvis', e.isIntersecting || e.boundingClientRect.top < 0);
  }, { rootMargin: '0px 0px -35% 0px' }).observe(root.querySelector('.ft-grid'));
  FK.typo(root);
})();
