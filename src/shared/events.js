/* events — события афиши: даты, повторы, порядок */
(function () {
  var FK = window.FK;
  if (FK.toEvent) return;

  FK.WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  FK.MON = {
    of: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    is: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'],
    at: ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'],
    sh: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
  };
  var DAYS = [/вс|воскрес/, /пн|понедельн/, /вт(?!о)|вторник/, /ср|сред/, /чт|четверг/, /пт|пятниц/, /сб|суббот/];

  FK.today = function () { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  FK.addDays = function (d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
  FK.iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
  // «2026-12-26» или «26.12.2026»
  FK.date = function (s) {
    var m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s || '');
    if (m) return new Date(+m[1], m[2] - 1, +m[3]);
    m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s || '');
    return m ? new Date(+m[3], m[2] - 1, +m[1]) : null;
  };
  FK.dayText = function (d) { return FK.WD[d.getDay()] + ', ' + d.getDate() + ' ' + FK.MON.of[d.getMonth()]; };
  FK.countText = function (n) {
    var a = n % 10, b = n % 100;
    return n + ' ' + (a === 1 && b !== 11 ? 'событие' : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? 'события' : 'событий');
  };

  FK.toEvent = function (p) {
    var f = FK.fields(p), rep = f['повтор'] || '', days = [], ph = FK.photos(p);
    if (/ежедн|каждый день/i.test(rep)) days = [0, 1, 2, 3, 4, 5, 6];
    else DAYS.forEach(function (re, i) { if (re.test(rep.toLowerCase())) days.push(i); });
    var entry = f['вход'] || '', kind = /вконтакт|личн|\bvk\b/i.test(entry) ? 'vk' : /регистрац|организатор/i.test(entry) ? 'org' : /билет/i.test(entry) ? 'paid' : '';
    var ban = ph.filter(function (x) { return x.key === 'баннер'; })[0] || ph[0];
    return {
      id: String(p.uid), title: FK.clean(p.title), short: f['коротко'] || '', type: f['тип'] || '', who: f['ведущий'] || FK.clean(p.descr),
      text: FK.clean(p.text), link: (p.buttonlink || '').trim(), date: FK.date(f['дата']), until: FK.date(f['до']),
      time: f['время'] || '', start: (f['время'] || '').split(/[–-]/)[0].trim(), days: days, rep: days.length ? rep : '',
      entry: entry, kind: kind, age: f['возраст'] || '', price: f['цена'] || '', kids: FK.yes(f['детям']), main: FK.yes(f['главное событие']),
      img: ph[0] ? ph[0].src : '', art: ban ? ban.src : '', bg: f['цвет баннера'] || '#32703A'
    };
  };
  FK.toEvents = function (list) { return list.map(FK.toEvent).filter(function (e) { return e.title && e.date; }); };

  // ближайший день события; у закончившегося повтора — null
  FK.nextDate = function (e) {
    if (!e.days.length) return e.date;
    var d = new Date(Math.max(e.date, FK.today()));
    for (var i = 0; i < 14; i++, d = FK.addDays(d, 1)) {
      if (e.until && d > e.until) return null;
      if (e.days.indexOf(d.getDay()) >= 0) return d;
    }
    return null;
  };
  // все показы с from до to (не включая), повторы разложены по дням: [{ e, d, i }]
  FK.dates = function (list, from, to) {
    var out = [];
    list.forEach(function (e, i) {
      if (!e.days.length) { if (e.date >= from && e.date < to) out.push({ e: e, d: e.date, i: i }); return; }
      for (var d = new Date(Math.max(from, e.date)); d < to && !(e.until && d > e.until); d = FK.addDays(d, 1))
        if (e.days.indexOf(d.getDay()) >= 0) out.push({ e: e, d: d, i: i });
    });
    return out.sort(function (a, b) { return a.d - b.d || a.e.time.localeCompare(b.e.time) || a.i - b.i; });
  };
})();
