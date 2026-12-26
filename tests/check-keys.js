/* 找出 app.js/index.html 里 T('xx') / TF('xx') 用到、但 EN 词表里没有的键 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'renderer');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const i18n = fs.readFileSync(path.join(root, 'i18n.js'), 'utf8');

// 取 EN 词表段（DICTS 里 en: { ... } 到 ja: 之前）
const start = i18n.indexOf('const EN');
const end = i18n.indexOf('const JA');
const en = i18n.slice(start, end);

const keys = new Set();
const re = /\bTF?\(\s*'((?:[^'\\]|\\.)*)'/g;
for (const src of [app, html]) {
  let m;
  while ((m = re.exec(src))) {
    const k = m[1];
    if (/[\u4e00-\u9fa5]/.test(k)) keys.add(k);
  }
}

const missing = [];
for (const k of keys) {
  const esc = k.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  if (!en.includes("'" + esc + "'") && !en.includes("'" + k + "'") && !en.includes('"' + k + '"')) missing.push(k);
}
console.log('KEYS ' + keys.size + ' MISSING ' + missing.length);
missing.sort().forEach((k) => console.log('  ' + k));
