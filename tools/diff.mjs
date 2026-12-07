// Сравнение двух наборов снимков (tools/shots.mjs): картинки, высоты секций, вычисленные стили.
// node tools/diff.mjs <эталон> <новое> [--out папка] [--detail]
// Пишет report.txt и картинки отличий в папку out (по умолчанию <новое>/_diff).
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const [A, B] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const oi = process.argv.indexOf('--out');
const OUT = oi > 0 ? process.argv[oi + 1] : path.join(B, '_diff');
const DETAIL = process.argv.includes('--detail');
fs.mkdirSync(OUT, { recursive: true });

// Снимки, которые от прогона к прогону могут немного отличаться сами по себе. По картинке их проверяем вручную,
// в итог не считаем; вычисленные стили этих мест сравниваются как обычно.
const MANUAL = [
  { w: [768, 820, 1024, 1180], f: 'sec-who.png', why: 'карусель «Чем ещё заняться» на планшете: первая карточка иногда сдвигается на 1–2 px' },
];
const manual = (w, f) => MANUAL.find(m => m.w.includes(+w) && m.f === f);

const lines = [];
const say = s => lines.push(s);
let totalBad = 0;

const widths = fs.readdirSync(A).filter(d => /^\d+$/.test(d)).sort((a, b) => a - b);
for (const w of widths) {
  const da = path.join(A, w), db = path.join(B, w);
  if (!fs.existsSync(db)) { say(`\n## ${w}: нет в новом наборе`); totalBad++; continue; }
  const out = [];

  // высоты секций
  const ia = readJSON(path.join(da, 'info.json')), ib = readJSON(path.join(db, 'info.json'));
  if (ia && ib) {
    if (ia.height !== ib.height) out.push(`высота страницы: ${ia.height} → ${ib.height} (${sign(ib.height - ia.height)})`);
    const mb = new Map(ib.sections.map(s => [s[0], s]));
    for (const s of ia.sections) {
      const t = mb.get(s[0]);
      if (!t || s[2] !== t[2]) out.push(`  ${s[0]}: высота ${s[2]} → ${t ? t[2] : 'нет'}${t ? ' (' + sign(t[2] - s[2]) + ')' : ''}`);
    }
    if (ib.scrollWidth > ib.innerWidth) out.push(`ГОРИЗОНТАЛЬНАЯ ПРОКРУТКА: ${ib.scrollWidth} > ${ib.innerWidth}`);
  }

  // картинки
  for (const f of fs.readdirSync(da).filter(f => f.endsWith('.png'))) {
    const fb = path.join(db, f);
    if (!fs.existsSync(fb)) { out.push(`${f}: нет снимка`); continue; }
    const pa = PNG.sync.read(fs.readFileSync(path.join(da, f))), pb = PNG.sync.read(fs.readFileSync(fb));
    if (pa.width !== pb.width || pa.height !== pb.height) { out.push(`${f}: размер ${pa.width}×${pa.height} → ${pb.width}×${pb.height}`); continue; }
    const diff = new PNG({ width: pa.width, height: pa.height });
    const n = pixelmatch(pa.data, pb.data, diff.data, pa.width, pa.height, { threshold: 0.1 });
    if (n && manual(w, f)) {
      lines.push(`  (${w}) ${f}: отличается ${n} пикс. — проверяем вручную: ${manual(w, f).why}`);
      fs.mkdirSync(path.join(OUT, w), { recursive: true });
      fs.writeFileSync(path.join(OUT, w, f), PNG.sync.write(diff));
    } else if (n) {
      out.push(`${f}: отличается ${n} пикс. (${(100 * n / (pa.width * pa.height)).toFixed(2)} %)`);
      fs.mkdirSync(path.join(OUT, w), { recursive: true });
      fs.writeFileSync(path.join(OUT, w, f), PNG.sync.write(diff));
    }
  }

  // вычисленные стили
  const sa = readJSON(path.join(da, 'styles.json')), sb = readJSON(path.join(db, 'styles.json'));
  if (sa && sb) {
    const secOf = y => { const s = (ia?.sections || []).filter(s => s[1] !== null && y >= s[1] && y < s[1] + s[2]).pop(); return s ? s[0] : 'вне секций'; };
    let missing = 0, added = 0; const props = {}; const wraps = []; const moved = {};
    for (const k in sa) {
      const x = sa[k], y = sb[k];
      if (!y) { missing++; continue; }
      for (const p in x) if (p !== 'r' && p !== 't' && x[p] !== y[p]) (props[p] ||= []).push(k);
      const dh = y.r[3] - x.r[3];
      if (x.t && x['display'] !== 'none' && x.r[3] > 0 && Math.abs(dh) >= 4) wraps.push(`  [${secOf(x.r[1])}] «${x.t}»: высота ${x.r[3]} → ${y.r[3]}`);
      if (x.r.some((v, i) => Math.abs(v - y.r[i]) > 1)) { const s = secOf(x.r[1]); moved[s] = (moved[s] || 0) + 1; }
    }
    for (const k in sb) if (!sa[k]) added++;
    if (missing || added) out.push(`элементы: пропало ${missing}, появилось ${added}`);
    for (const p in props) {
      out.push(`свойство ${p}: изменилось у ${props[p].length} эл.`);
      if (DETAIL) props[p].slice(0, 8).forEach(k => out.push(`    ${k}: ${sa[k][p]} → ${sb[k][p]}`));
    }
    const mv = Object.entries(moved).map(([s, n]) => `${s} ${n}`).join(', ');
    if (mv) out.push(`сдвинулись или изменили размер (по секциям): ${mv}`);
    if (wraps.length) { out.push(`тексты другой высоты (переносы строк): ${wraps.length}`); out.push(...wraps.slice(0, DETAIL ? 400 : 40)); }
  }

  say(`\n## ${w}` + (out.length ? '' : ': совпадает'));
  lines.push(...out);
  totalBad += out.length;
}
say(totalBad ? `\nИТОГ: есть отличия (${totalBad} строк)` : '\nИТОГ: полностью совпадает');
fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n'));
console.log(lines.join('\n'));
process.exitCode = totalBad ? 1 : 0;

function readJSON(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } }
function sign(n) { return (n > 0 ? '+' : '') + n; }
