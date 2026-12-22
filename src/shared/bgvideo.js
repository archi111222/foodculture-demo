/* bgvideo — фоновое видео: грузится, когда блок рядом, играет только на экране и никогда под открытым окном */
(function () {
  var FK = window.FK;
  if (FK.bgVideo) return;
  FK.isUrl = function (s) { return /^https?:/.test(s || ''); };
  FK.bgVideo = function (video, src, box, when, onStart) {
    if (!FK.isUrl(src)) return;
    var seen = false;
    function sync() {
      if (!seen || FK.locked()) { video.pause(); return; }
      if (!video.src) { video.src = src; if (onStart) onStart(); }
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }
    new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; sync(); }, when).observe(box);
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  };
})();
