const fs = require('fs');
const path = require('path');
const pairs = require('./ui-pairs.json');
const f = path.join(__dirname, '..', 'renderer', 'i18n.js');
let s = fs.readFileSync(f, 'utf8');
const have = new Set();
s.replace(/(?:^|\n)\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")\s*:/g, (m, k) => { have.add(k); return m; });
const lines = [];
let n = 0;
for (const [zh, en] of pairs) {
  const key = JSON.stringify(zh);
  if (have.has(key) || have.has("'" + zh.replace(/'/g, "\\'") + "'")) continue;
  lines.push('    ' + key + ': ' + JSON.stringify(en) + ',');
  n++;
}
const anchor = "    '示例集合': 'Example collection',";
s = s.replace(anchor, lines.join('\n') + (lines.length ? '\n' : '') + anchor);
fs.writeFileSync(f, s, 'utf8');
console.log('ADDED ' + n + ' of ' + pairs.length);
