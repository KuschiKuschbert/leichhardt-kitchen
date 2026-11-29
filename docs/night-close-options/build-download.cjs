// Run with Node to refresh the single file a cook can open away from the repo.
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.resolve(__dirname, name), 'utf8');

let html = read('index.html');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, name) => {
  const css = read(name).replace(/url\('([^']+\.woff2)'\)/g, (_, font) => {
    const data = fs.readFileSync(path.resolve(__dirname, font)).toString('base64');
    return "url('data:font/woff2;base64," + data + "')";
  });
  return '<style>\n' + css + '\n</style>';
});
const scripts = [];
html = html.replace(/<script defer src="([^"]+)"><\/script>\n?/g, (_, name) => {
  scripts.push('<script>\n' + read(name) + '\n</script>');
  return '';
});
html = html.replace('</body>', () => scripts.join('\n') + '\n</body>');
fs.writeFileSync(path.join(__dirname, 'night-close.html'), html);
