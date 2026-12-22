/* uses: core, dots, bgvideo */
(function () {
  var root = FK.start('vb-fkpt', 1);
  if (!root) return;
  if (FK.framed) root.style.setProperty('--ptvh', '9px');       // в редакторе высота блока не зависит от экрана

  // «Обсудить событие», «Оставить заявку», «Обсудить рекламу» — формы в общем блоке окон
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-form]');
    if (b) FK.emit('fk:open', { kind: 'form', form: b.getAttribute('data-form') });
  });

  // в баннере фото; если в «Контент» вписать ссылку на .mp4 — вместо фото пойдёт видео
  var video = root.querySelector('.pt-vid2'), photo = root.querySelector('.pt-ph2');
  FK.bgVideo(video, (root.querySelector('.pt-loop').getAttribute('href') || '').trim(), root.querySelector('.pt-ban'), { rootMargin: '600px 0px' },
    function () { video.hidden = false; photo.hidden = true; });

  FK.dots(root.querySelector('.pt-cards'), 'pt-dots');
  FK.typo(root);
})();
