/* uses: core, frames, bgvideo */
(function () {
  var root = FK.start('vb-fkvb', 1);
  if (!root) return;
  if (FK.framed) root.style.setProperty('--vbvh', '9px');       // в редакторе высота блока не зависит от экрана
  var band = root.querySelector('.vb'), video = band.querySelector('video'), data = root.querySelector('.vb-data');
  function link(sel, attr) { var s = (data.querySelector(sel).getAttribute(attr) || '').trim(); return FK.isUrl(s) ? s : ''; }
  var poster = link('.vb-poster', 'src'), loop = link('.vb-loop', 'href'), full = link('.vb-full', 'href');

  if (poster) video.poster = poster;
  root.querySelector('.vb-play').hidden = !full;                 // нет ролика со звуком — нет и кнопки
  FK.bgVideo(video, loop, band, { threshold: .2 });              // само видео position:fixed, поэтому следим за полосой
  root.addEventListener('click', function (e) {
    if (e.target.closest('[data-vb-open]') && full)
      FK.emit('fk:open', { kind: 'reel', src: full, poster: poster, cap: FK.clean(data.querySelector('.vb-cap').textContent), label: 'Видео о фудхолле', wide: true });
  });

  function frames() { FK.frames(root); }
  frames(); FK.onResize(frames); addEventListener('load', frames);
})();
