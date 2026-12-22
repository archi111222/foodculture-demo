/* catalog — данные из каталога Тильды: один запрос на раздел, общий для всех блоков страницы */
(function () {
  var FK = window.FK;
  if (FK.cat) return;

  FK.PART = { rest: '964513424483', events: '615532692053', reels: '486687164583', near: '838771307833' };
  FK.PODNOS = 'https://main.fudkultura.podnos.online/';

  var asked = {};
  FK.cat = function (part) {
    return asked[part] || (asked[part] = new Promise(function (done) {
      var n = 0, tries = 0;
      (function go() {
        var api = window.TildaCatalogSDK && window.TildaCatalogSDK.Api;
        if (api) api.getProductsList({ storepartuid: part, size: 100 })
          .then(function (r) { done((r && r.data && r.data.products) || []); })
          .catch(function () { if (++tries < 3) setTimeout(go, tries * 1500); else done([]); });      // сеть моргнула — пробуем ещё дважды
        else if (++n < 150) setTimeout(go, 100);
        else done([]);
      })();
    }));
  };
  // список с прошлого визита показываем сразу, свежий приходит следом. use(products) зовём только при изменениях
  FK.catLive = function (part, use) {
    var key = 'fk-cat-' + part, was = '', shown = false;
    if (!FK.framed) try { was = localStorage.getItem(key) || ''; var old = was && JSON.parse(was); if (old && old.length) { shown = true; use(old); } } catch (e) { was = ''; }
    FK.cat(part).then(function (list) {
      var now = JSON.stringify(list);
      if (shown && (now === was || !list.length)) return;
      if (list.length && !FK.framed) try { localStorage.setItem(key, now); } catch (e) {}
      use(list);
    });
  };

  // характеристики товара: { 'дата': '2026-12-26', … }
  FK.fields = function (p) {
    var o = {}, c = p.characteristics;
    if (typeof c === 'string') try { c = JSON.parse(c); } catch (e) { c = []; }
    if (c && !Array.isArray(c) && Array.isArray(c.title)) c = c.title.map(function (t, i) { return { title: t, value: (c.value || [])[i] }; });
    (Array.isArray(c) ? c : []).forEach(function (x) { if (x && x.title) o[FK.clean(x.title).toLowerCase()] = FK.clean(x.value); });
    return o;
  };
  // фото товара: { src, alt — подпись, key — подпись маленькими буквами }
  FK.photos = function (p) {
    var g = [];
    try { g = JSON.parse(p.gallery || '[]') || []; } catch (e) {}
    return g.map(function (x) { var alt = FK.clean(x && x.alt); return { src: (x && (x.img || x.url)) || '', alt: alt, key: alt.toLowerCase() }; })
      .filter(function (x) { return x.src; });
  };
  FK.yes = function (v) { return /^(да|yes|\+|1|true)/i.test(v || ''); };
  function split(v) { return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }

  // ресторан
  FK.toRest = function (p) {
    var f = FK.fields(p), groups = split(f['кухня']);
    var r = {
      uid: String(p.uid), name: FK.clean(p.title), cui: FK.clean(p.descr), about: FK.clean(p.text), pod: (p.buttonlink || '').trim(),
      groups: groups, g: groups[0] || '', g2: groups[1] || '', n: f['номер на схеме'] || '', take: f['что попробовать'] || '',
      hrs: f['часы'] || '', site: f['сайт'] || '', note: f['пометка'] || '', soon: /скоро/i.test(f['меню'] || ''),
      pv: '', lg: '', lgm: '', hall: '', gal: [], menu: []
    };
    FK.photos(p).forEach(function (x, i) {
      if (x.key === 'логотип') r.lg = x.src;
      else if (x.key === 'логотип на схеме') r.lgm = x.src;
      else if (x.key === 'фото корнера') r.hall = x.src;
      else if (/^меню(:|$)/.test(x.key)) r.menu.push({ src: x.src, alt: x.alt.replace(/^меню:\s*/i, '') });
      else if (!r.pv && (x.key.indexOf('превью') === 0 || i === 0)) r.pv = x.src;
      else r.gal.push(x);
    });
    return r;
  };
  FK.toRests = function (list) {
    return list.map(FK.toRest).filter(function (r) { return r.name; })
      .sort(function (a, b) { return (parseInt(a.n, 10) || 999) - (parseInt(b.n, 10) || 999); });
  };
  FK.restList = [];     // что показано сейчас: заполняет блок «Рестораны», читают окна
  FK.rests = function () {
    if (FK.restList.length) return Promise.resolve(FK.restList);
    return FK.cat(FK.PART.rest).then(function (l) { return FK.restList.length ? FK.restList : (FK.restList = FK.toRests(l)); });
  };

  // место «Рядом»
  FK.toNear = function (p) {
    var x = { uid: 'nb' + p.uid, name: FK.clean(p.title), cui: FK.clean(p.descr), about: FK.clean(p.text), link: (p.buttonlink || '').trim(), n: FK.fields(p)['номер на схеме'] || '', img: '', lg: '', lgm: '' };
    FK.photos(p).forEach(function (f) { if (f.key === 'логотип') x.lg = f.src; else if (f.key === 'логотип на схеме') x.lgm = f.src; else if (!x.img) x.img = f.src; });
    return x;
  };
  // название без кавычек, регистра и «ё» — чтобы находить место по надписи на кнопке
  FK.nameKey = function (s) { return String(s || '').toLowerCase().replace(/[«»"'“”„]/g, '').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim(); };
})();
