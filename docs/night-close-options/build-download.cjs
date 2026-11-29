// Build the comparison or the scheduled transition as a single offline HTML file.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.resolve(__dirname, name), 'utf8');
const transition = process.argv[2] === 'transition';
let html = read(transition ? 'service-source.html' : 'index.html');
if (transition) {
  const tokens = read('../../css/app.css').match(/^:root\s*\{[^}]+\}/m)[0];
  html = html.replace('<style data-app-palette></style>', '<style data-app-palette>' + tokens + '</style>');
}
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, name) => {
  const css = read(name).replace(/url\(\s*['"]?([^'"()\s]+)['"]?\s*\)/g, (original, source) => {
    if (/^(data:|#)/.test(source)) return original;
    const mime = { '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' }[path.extname(source)];
    if (!mime) throw new Error('Unknown asset ' + source);
    const data = fs.readFileSync(path.resolve(__dirname, path.dirname(name), source)).toString('base64');
    return "url('data:" + mime + ";base64," + data + "')";
  });
  return '<style>\n' + css + '\n</style>';
});
const scripts = [];
html = html.replace(/<script defer src="([^"]+)"><\/script>\n?/g, (_, name) => {
  scripts.push('<script>\n' + read(name) + '\n</script>');
  return '';
});
html = html.replace('</body>', () => scripts.join('\n') + '\n</body>');
fs.writeFileSync(path.join(__dirname, transition ? 'transition.html' : 'night-close.html'), html);
