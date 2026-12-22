// Сборка блоков для Тильды: src/blocks/<блок>/{markup.html, style.css, script.js} + src/shared/*.js -> tilda/<блок>.html
// Правим файлы в src/, запускаем сборку, готовый файл из tilda/ вставляем в вайб-блок.
//   node src/build.js                       все блоки в tilda/
//   node src/build.js --out папка           в другую папку
//   node src/build.js --out папка --test    для тестовой страницы: формы никуда не отправляют заявки
const fs = require('fs'), path = require('path');
const arg = n => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; };
const src = __dirname, out = arg('out') || path.join(src, '..', 'tilda'), test = process.argv.includes('--test');
const read = f => fs.readFileSync(f, 'utf8').trim();
const SDK = '<script src="https://static.tildacdn.com/js/tilda-catalog-public-sdk-1.0.min.js" charset="utf-8" async></script>';
// какая общая часть за какие функции отвечает — чтобы не забыть её подключить
const OWNS = {
  frames: /FK\.(frames|band)\b/,
  catalog: /FK\.(cat|catLive|PART|toRests?|rests|restList|toNear|fields|photos|PODNOS)\b/,
  events: /FK\.(toEvents?|dates|nextDate|MON|WD|today|iso|dayText|countText)\b/,
  dots: /FK\.dots\b/,
  bgvideo: /FK\.(bgVideo|isUrl)\b/
};

fs.mkdirSync(out, { recursive: true });
for (const name of fs.readdirSync(path.join(src, 'blocks')).sort()) {
  const dir = path.join(src, 'blocks', name);
  const css = read(dir + '/style.css'), js = read(dir + '/script.js');
  let html = read(dir + '/markup.html');
  if (test) html = html.replace(/<input[^>]*name="formservices\[\]"[^>]*>\s*/g, '');

  // первая строка скрипта «/* uses: core, frames */» — какие общие части нужны блоку
  const uses = (/^\/\* uses: ([\w, ]+) \*\//.exec(js) || [, ''])[1].split(/,\s*/).filter(Boolean);
  for (const part in OWNS) if (OWNS[part].test(js) !== uses.includes(part)) console.log(`${name}: проверьте «uses» — ${part}`);

  const shared = uses.map(part => read(path.join(src, 'shared', part + '.js'))).join('\n\n');
  const file = [
    html,
    `<style>\n${css}\n</style>`,
    `<script>\n${shared}\n</script>`,
    uses.includes('catalog') ? SDK : '',
    `<script>\n${js.replace(/^\/\* uses:.*\n/, '')}\n</script>`
  ].filter(Boolean).join('\n') + '\n';
  fs.writeFileSync(path.join(out, name + '.html'), file);
  console.log(name.padEnd(14), String(Math.round(file.length / 1024)).padStart(4) + ' КБ');
}
