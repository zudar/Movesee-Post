/* 一次性整理脚本：把 toast(...) 里的中文字面量包进 T('...')，并列出未收录的短语
   用法：node tests/wrap-toast.js [--write] */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'renderer', 'app.js');
let src = fs.readFileSync(file, 'utf8');
const write = process.argv.includes('--write');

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
    else if (c === ')') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

let out = '';
let i = 0;
while (i < src.length) {
  const idx = src.indexOf('toast(', i);
  if (idx < 0) { out += src.slice(i); break; }
  // 跳过 function toast( 定义
  const head = src.slice(Math.max(0, idx - 12), idx);
  out += src.slice(i, idx);
  const open = idx + 'toast'.length;
  const close = matchParen(src, open);
  if (close < 0) { out += src.slice(idx); break; }
  let inner = src.slice(open + 1, close);

  // 只包裹「表达式起始位置」的中文字面量（即拼接串的第一段 / 三元分支），
  // 避免把 '...' + x + ' 个，更新 ' 这种尾巴碎片也包进去
  inner = inner.replace(/(^|[,(?:]\s*)'((?:[^'\\]|\\.)*)'/g, (m, pre, body, offset, whole) => {
    const head = whole.slice(0, offset + pre.length);
    if (/\bTF?\($/.test(head)) return m; // 已经是 T(...) / TF(...) 的参数
    if (!CJK.test(body)) return m;
    found.add(body);
    return pre + "T('" + body + "')";
  });

  out += src.slice(idx, open + 1) + inner + ')';
  i = close + 1;
}

if (write && out !== src) fs.writeFileSync(file, out, 'utf8');
const list = [...found].sort();
console.log('WRAPPED ' + list.length);
list.forEach((s) => console.log('  ' + s));
