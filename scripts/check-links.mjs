import { readFileSync, readdirSync } from 'node:fs';
import { parse, walkSync, ELEMENT_NODE } from 'ultrahtml';

const origin = 'https://local.invalid';
const files = new Set(readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter(file => file.isFile())
  .map(file => file.parentPath.slice(4) + '/' + file.name));
const pages = new Map();
const links = [];
for (const path of files) {
  if (!path.endsWith('.html')) continue;
  const html = readFileSync('dist' + path, 'utf8');
  const ids = new Set();
  pages.set(path, ids);
  walkSync(parse(html), node => {
    if (node.type !== ELEMENT_NODE) return;
    const { id, href, src } = node.attributes;
    if ('data-draft' in node.attributes) throw new Error('Черновик в сборке ' + path);
    if (id) ids.add(id);
    if (id === 'search-index') {
      const items = JSON.parse(node.children[0].value);
      for (const item of items) {
        if (item.draft) throw new Error('Черновик в поиске ' + item.url);
        links.push({ path, value: item.url, url: new URL(item.url, origin) });
      }
    }
    for (const value of [href, src]) {
      if (!value) continue;
      const url = new URL(value, origin + path);
      if (url.origin === origin) links.push({ path, value, url });
    }
  });
}

for (const { path, value, url } of links) {
  let target = decodeURIComponent(url.pathname);
  if (target.endsWith('/')) target += 'index.html';
  const anchor = decodeURIComponent(url.hash.slice(1));
  if (!files.has(target) || (anchor && pages.has(target) && !pages.get(target).has(anchor))) {
    console.error(path + ' → ' + value);
    process.exitCode = 1;
  }
}
console.log('Страниц — ' + pages.size + ', внутренних ссылок и ресурсов — ' + links.length);
