/* 收集 index.html 的 title="..." 与 app.js 里 title: '...' / .title = '...' 的中文，检查 EN 词表覆盖 */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'renderer');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const i18n = fs.readFileSync(path.join(root, 'i18n.js'), 'utf8');
const en = i18n.slice(i18n.indexOf('const EN'), i18n.indexOf('const JA'));
const CJK = /[\u4e00-\u9fa5]/;

const found = new Set();
let m;
const re1 = /title="([^"]*)"/g;
while ((m = re1.exec(html))) if (CJK.test(m[1])) found.add(m[1]);
const re2 = /title:\s*'((?:[^'\\]|\\.)*)'/g;
while ((m = re2.exec(app))) if (CJK.test(m[1])) found.add(m[1]);
const re3 = /\.title\s*=\s*'((?:[^'\\]|\\.)*)'/g;
while ((m = re3.exec(app))) if (CJK.test(m[1])) found.add(m[1]);

const missing = [...found].filter((k) => !en.includes("'" + k + "'") && !en.includes('"' + k + '"'));
console.log('TITLES ' + found.size + ' MISSING ' + missing.length);
missing.sort().forEach((k) => console.log('  ' + k));
