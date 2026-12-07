// Эталонные снимки сайта: секции, шапка, окна и состояния на всех ширинах,
// плюс вычисленные стили всех элементов (для сравнения точнее, чем по картинкам).
// node tools/shots.mjs --root ../site --out ../reference/v1.69b [--widths 390,1440] [--only sections|states] [--jobs 3]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { serve } from './server.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = arg('root', '.');
const OUT = arg('out', 'shots');
const ONLY = arg('only', 'all');
const JOBS = +arg('jobs', 3);

// ширина → [высота окна, устройство]: m — телефон, t — планшет (касание, без наведения), d — компьютер с мышью
const DEV = {
  360: [780, 'm'], 390: [844, 'm'], 700: [1000, 'm'],
  768: [1024, 't'], 820: [1180, 't'], 1024: [768, 't'], 1180: [820, 't'],
  1280: [800, 'd'], 1366: [768, 'd'], 1440: [900, 'd'], 1920: [1080, 'd'],
};
const WIDTHS = arg('widths', Object.keys(DEV).join(',')).split(',').map(Number);

// «сегодня» для страницы: 5 ноября 2026, полдень по Москве (фудхолл открыт)
const NOW = new Date('2026-11-05T12:00:00+03:00');

const SECTIONS = ['section.hero', '#food', '#afisha', '#was', '#who', '#vband', '#space', '#route', '#partners', '#contacts'];

// состояния: [имя, действие, что снимать: 'view' — экран, селектор — элемент, условие по ширине]
const STATES = [
  ['rest', p => click(p, '#food-grid [data-rest]'), 'view'],
  ['rest-map', async p => { await click(p, '#food-grid [data-rest]'); await settle(p); await click(p, '#modal [data-map]'); }, 'view'],
  ['event', p => click(p, '#afisha [data-ev]'), 'view'],
  ['cal', p => click(p, '[data-cal-open]'), 'view'],
  ['nb', p => click(p, '#who [data-nb]'), 'view'],
  ['pod', p => click(p, '[data-pod-url]'), 'view'],
  ['rules', p => click(p, '[data-rules]'), 'view'],
  ['form', p => click(p, '[data-modal="org"]'), 'view'],
  ['vband', p => click(p, '[data-vb-open]'), 'view'],
  ['reel', clickReel, 'view'],
  ['burger', async p => { await p.evaluate(() => scrollTo(0, 1500)); await settle(p); await click(p, 'button.burger'); }, 'view', w => w <= 1279],
  ['sp-full', p => click(p, '#sp-mapw'), 'view', w => w <= 640],
  ['af-filter', p => jsClick(p, '#afisha', '#af-filter button', 1), '#afisha'],
  ['fd-filter', p => jsClick(p, '#food', '#fd-filter button', 1), '#food'],
  ['cookie', async p => { await p.evaluate(() => { localStorage.removeItem('fk-ck'); }); await p.reload(); await prepareLight(p); await p.clock.runFor(2000); }, '#ck'],
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

// нажать n-й видимый элемент: поставить его в центр экрана, дать странице успокоиться, нажать из страницы.
// Свою прокрутку не доверяем Playwright: он докручивает по-разному, и фон под окнами плавает.
async function click(p, sel, n = 0) {
  const ok = await p.evaluate(([s, n]) => {
    const el = [...document.querySelectorAll(s)].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')[n];
    if (!el) return false;
    el.scrollIntoView({ block: 'center', inline: 'nearest' }); window.__shotEl = el; return true;
  }, [sel, n]);
  if (!ok) throw new Error('нет элемента ' + sel);
  await settle(p);
  await p.evaluate(() => window.__shotEl.click());
}
// кнопки фильтров: прокрутить к началу секции и нажать
async function jsClick(p, sec, sel, n) {
  await p.evaluate(s => scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY), sec);
  await settle(p);
  await p.evaluate(([s, n]) => document.querySelectorAll(s)[n].click(), [sel, n]);
}
async function clickReel(p) {
  await p.evaluate(() => scrollTo(0, document.getElementById('was').getBoundingClientRect().top + scrollY)); await settle(p);
  const c = await p.evaluate(() => {
    const v = document.getElementById('rb-view').getBoundingClientRect(); let best, bd = 1e9;
    document.querySelectorAll('.rb-t').forEach(t => { const r = t.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - (v.left + v.width / 2)); if (d < bd) { bd = d; best = r; } });
    return { x: best.left + best.width / 2, y: best.top + best.height / 2 };
  });
  await p.mouse.click(c.x, c.y);
}

// дать отработать событиям и таймерам страницы (часы подменены), затем остановить анимации:
// полоска слайдера и бегущая строка — на нуле, остальное — в конечном состоянии
// Наблюдатели видимости и прокрутка приходят в реальном времени, поэтому повторяем,
// пока классы страницы, прокрутка (и внутренняя у списков) не перестанут меняться и не останется движения.
async function settle(p, ms = 1200) {
  await sleep(120); await p.clock.runFor(ms);
  let prev = '', same = 0;
  for (let i = 0; i < 20 && same < 2; i++) {
    await sleep(150); await p.clock.runFor(300);
    const st = await p.evaluate(() => {
      let n = 0;
      document.getAnimations().forEach(a => {
        const t = a.effect && a.effect.target;
        const hold = a.constructor.name !== 'CSSTransition' && (a.effect.getComputedTiming().iterations === Infinity || (t && t.matches && t.matches('.bars i')));
        if (hold) { if (a.playState !== 'paused' || a.currentTime !== 0) { a.pause(); a.currentTime = 0; } }
        else if (a.playState !== 'finished') { a.finish(); n++; }
      });
      let sc = '';
      for (const e of document.body.querySelectorAll('*')) if (e.scrollTop || e.scrollLeft) sc += e.scrollTop + ':' + e.scrollLeft + ',';
      sc += [...document.querySelectorAll('.rb-track,.sl .slide.on')].map(e => e.style.transform + e.className).join(',');
      return n + '|' + document.documentElement.className + '|' + document.body.className + '|' + scrollY + '|' + sc;
    });
    same = st === prev && st.startsWith('0|') ? same + 1 : 0;
    prev = st;
  }
  await sleep(50);
}

// дождаться загрузки шрифтов и картинок
async function waitNet(p, pending) {
  for (let i = 0; i < 100; i++) {
    const ok = await p.evaluate(() => [...document.images].every(im => im.complete || im.loading === 'lazy' && !im.getBoundingClientRect().height));
    if (ok && pending.n === 0) return;
    await sleep(100);
  }
}

async function prepare(p) {
  await p.evaluate(() => document.fonts.ready);
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  const vh = p.viewportSize().height;
  for (let y = 0; y < H; y += Math.round(vh * .6)) { await p.evaluate(y => scrollTo(0, y), y); await p.clock.runFor(120); await sleep(40); }
  await p.evaluate(() => scrollTo(0, 0));
  await waitNet(p, p._pending);
  await settle(p);
}

// для окон и состояний: без прокрутки всей страницы
async function prepareLight(p) {
  await p.evaluate(() => document.fonts.ready);
  await waitNet(p, p._pending);
  await settle(p);
}

async function newPage(browser, w, errs) {
  const [h, kind] = DEV[w];
  const ctx = await browser.newContext({
    viewport: { width: w, height: h }, deviceScaleFactor: 1,
    isMobile: kind !== 'd', hasTouch: kind !== 'd', reducedMotion: 'no-preference',
  });
  const p = await ctx.newPage();
  p._pending = { n: 0 };
  await p.clock.install({ time: NOW });
  await p.addInitScript(() => {
    // cookie-плашка снимается отдельным состоянием
    try { if (!sessionStorage.getItem('shot-ck')) { localStorage.setItem('fk-ck', '1'); sessionStorage.setItem('shot-ck', '1'); } } catch (e) { }
    // слайдер листается по окончании полоски — держим полоску и бегущую строку на месте с самого начала
    const mo = new MutationObserver(() => {
      if (!document.head) return;
      const st = document.createElement('style'); st.textContent = '.bars i,.logos-in{animation-play-state:paused!important}';
      document.head.appendChild(st); mo.disconnect();
    });
    mo.observe(document, { childList: true, subtree: true });
    // и на случай, если полоска всё же успела дойти до конца (под нагрузкой), — слайдер не узнает об этом
    window.addEventListener('animationend', e => { if (e.target.matches && e.target.matches('.bars i')) e.stopImmediatePropagation(); }, true);
    // лента рилсов листается сама, пока над ней нет мыши, — «наводим» мышь
    document.addEventListener('DOMContentLoaded', () => { const v = document.getElementById('rb-view'); if (v) v.dispatchEvent(new MouseEvent('mouseenter')); });
  });
  await p.route(/\.mp4(\?|$)/, r => r.abort()); // видео — постером
  p.on('request', () => p._pending.n++);
  p.on('requestfinished', () => p._pending.n--);
  p.on('requestfailed', r => { p._pending.n--; if (!/\.mp4/.test(r.url())) errs.push('нет файла: ' + r.url()); });
  p.on('pageerror', e => errs.push('ошибка: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('консоль: ' + m.text()); });
  return p;
}

const STYLE_PROPS = ['display', 'position', 'visibility', 'opacity', 'z-index', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-transform', 'text-align', 'white-space', 'color', 'background-color', 'background-image', 'background-size', 'background-position', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'outline', 'box-shadow', 'text-shadow', 'margin', 'padding', 'gap', 'grid-template-columns', 'flex-direction', 'justify-content', 'align-items', 'overflow-x', 'overflow-y', 'transform', 'filter', 'clip-path', 'object-fit', 'object-position', 'fill', 'stroke', 'text-decoration', 'cursor', 'mask-image'];

async function dumpStyles(p) {
  return p.evaluate(PROPS => {
    const out = {};
    const keyOf = el => {
      const parts = [];
      for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
        if (e.id && e !== el) { parts.unshift('#' + e.id); break; }
        const sib = e.parentElement ? [...e.parentElement.children].filter(c => c.tagName === e.tagName) : [e];
        parts.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (sib.length > 1 ? ':' + (sib.indexOf(e) + 1) : ''));
      }
      return parts.join('>');
    };
    for (const el of document.body.querySelectorAll('*')) {
      if (/^(SCRIPT|STYLE|SYMBOL|DEFS)$/i.test(el.tagName) || el.closest('symbol,defs')) continue;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
      const v = { r: [r.x, r.y + scrollY, r.width, r.height].map(x => Math.round(x * 2) / 2) };
      if (own) v.t = own.slice(0, 50);
      for (const k of PROPS) v[k] = cs.getPropertyValue(k);
      out[keyOf(el)] = v;
    }
    return out;
  }, STYLE_PROPS);
}

async function shootWidth(browser, w) {
  const dir = path.join(OUT, String(w));
  fs.mkdirSync(dir, { recursive: true });
  const errs = [];
  const log = [];

  if (ONLY !== 'states') {
    const p = await newPage(browser, w, errs);
    await p.goto(BASE);
    await prepare(p);
    const info = await p.evaluate(SEC => ({
      html: document.documentElement.className, body: document.body.className,
      scrollWidth: document.documentElement.scrollWidth, innerWidth,
      height: document.documentElement.scrollHeight,
      sections: SEC.concat('header.head').map(s => { const e = document.querySelector(s); if (!e) return [s, null]; const r = e.getBoundingClientRect(); return [s, Math.round(r.top + scrollY), Math.round(r.height)]; }),
    }), SECTIONS);
    if (info.scrollWidth > info.innerWidth) log.push(`горизонтальная прокрутка: ${info.scrollWidth} > ${info.innerWidth}`);
    fs.writeFileSync(path.join(dir, 'styles.json'), JSON.stringify(await dumpStyles(p)));
    // секции — шапку на время снимков прячем, она снимается отдельно
    await p.addStyleTag({ content: 'html.shot-nohead .head{visibility:hidden!important}' });
    await p.evaluate(() => document.documentElement.classList.add('shot-nohead'));
    for (const s of SECTIONS) {
      const top = await p.evaluate(s => { const e = document.querySelector(s); return e && e.offsetParent !== null ? Math.round(e.getBoundingClientRect().top + scrollY) : null; }, s);
      if (top === null) { log.push('нет секции ' + s); continue; }
      await p.evaluate(t => scrollTo(0, t), top);
      await settle(p, 2500);
      await p.locator(s).screenshot({ path: path.join(dir, 'sec-' + s.replace(/\W+/g, '') + '.png'), animations: 'allow', caret: 'hide' });
    }
    // шапка: появляется, когда прокрутили первый экран
    await p.evaluate(() => { document.documentElement.classList.remove('shot-nohead'); const f = document.getElementById('food'); scrollTo(0, f.getBoundingClientRect().top + scrollY + 300); });
    await settle(p);
    await p.locator('header.head').screenshot({ path: path.join(dir, 'sec-head.png'), animations: 'allow' });
    fs.writeFileSync(path.join(dir, 'info.json'), JSON.stringify(info, null, 1));
    await p.context().close();
  }

  if (ONLY !== 'sections') {
    for (const [name, act, what, cond] of STATES) {
      if (cond && !cond(w)) continue;
      const p = await newPage(browser, w, errs);
      try {
        await p.goto(BASE);
        await prepareLight(p);
        await act(p);
        await settle(p, 1500);
        await waitNet(p, p._pending);
        await settle(p, 300);
        const file = path.join(dir, 'st-' + name + '.png');
        if (what === 'view') await p.screenshot({ path: file, animations: 'allow' });
        else await p.locator(what).screenshot({ path: file, animations: 'allow' });
      } catch (e) { log.push(`состояние ${name}: ${e.message.split('\n')[0]}`); }
      await p.context().close();
    }
  }
  fs.writeFileSync(path.join(dir, 'errors.txt'), [...log, ...errs].join('\n'));
  console.log(w, log.length + errs.length ? `замечаний: ${log.length + errs.length}` : 'ок');
}

const { srv, url: BASE } = await serve(ROOT);
const browser = await chromium.launch();
const queue = [...WIDTHS];
await Promise.all(Array.from({ length: JOBS }, async () => { while (queue.length) await shootWidth(browser, queue.shift()); }));
await browser.close();
srv.close();
