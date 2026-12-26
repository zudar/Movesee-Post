/* 把 app.js 里 title: '中文' / .title = '中文' 包进 T() */
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'app.js');
let s = fs.readFileSync(f, 'utf8');
const CJK = /[\u4e00-\u9fa5]/;
const hits = new Set();

s = s.replace(/title:\s*'((?:[^'\\]|\\.)*)'/g, (m, body) => {
  if (!CJK.test(body)) return m;
  hits.add(body);
  return "title: T('" + body + "')";
});

s = s.replace(/\.title\s*=\s*'((?:[^'\\]|\\.)*)'/g, (m, body) => {
  if (!CJK.test(body)) return m;
  hits.add(body);
  return ".title = T('" + body + "')";
});

fs.writeFileSync(f, s, 'utf8');
console.log('WRAPPED ' + hits.size);
