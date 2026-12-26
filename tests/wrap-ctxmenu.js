/* 把 showCtxMenu(...) 里的 label/hint 中文字面量包进 T()，并列出未收录短语 */
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'app.js');
let src = fs.readFileSync(f, 'utf8');
const CJK = /[\u4e00-\u9fa5]/;
const found = new Set();

function matchParen(s, openIdx) {
  let depth = 0;
  let inStr = null;
  for (let i = openIdx; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      if (c === '\\') { i++; continue; }
      if (c === inStr) inStr = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') { inStr = c; continue; }
    if (c === '(') depth++;
    else if (c === ')') { depth--; if (!depth) return i; }
  }
  return -1;
}

let out = '';
let i = 0;
while (i < src.length) {
  const idx = src.indexOf('showCtxMenu(', i);
  if (idx < 0) { out += src.slice(i); break; }
  out += src.slice(i, idx);
  const open = idx + 'showCtxMenu'.length;
  const close = matchParen(src, open);
  if (close < 0) { out += src.slice(idx); break; }
  let inner = src.slice(open + 1, close);
  inner = inner.replace(/\b(label|hint):\s*'((?:[^'\\]|\\.)*)'/g, (m, key, body) => {
    if (!CJK.test(body)) return m;
    found.add(body);
    return key + ": T('" + body + "')";
  });
  out += src.slice(idx, open + 1) + inner + ')';
  i = close + 1;
}

fs.writeFileSync(f, out, 'utf8');
const list = [...found].sort();
console.log('WRAPPED ' + list.length);
list.forEach((s) => console.log('  ' + s));
