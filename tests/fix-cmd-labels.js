const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'app.js');
let s = fs.readFileSync(f, 'utf8');
const pairs = [
  ["const pre = scriptEditor('请求前脚本',", "const pre = scriptEditor(T('请求前脚本'),"],
  ["const post = scriptEditor('请求后脚本',", "const post = scriptEditor(T('请求后脚本'),"],
  ["    cmdEditor(\n      '请求前命令行',", "    cmdEditor(\n      T('请求前命令行'),"],
  ["    cmdEditor(\n      '请求后命令行',", "    cmdEditor(\n      T('请求后命令行'),"]
];
let bad = [];
for (const [a, b] of pairs) {
  const n = s.split(a).length - 1;
  if (n !== 1) bad.push('found ' + n + ': ' + a.replace(/\n/g, '\\n'));
  s = s.split(a).join(b);
}
if (bad.length) { console.log('FAILED\n' + bad.join('\n')); process.exit(1); }
fs.writeFileSync(f, s, 'utf8');
console.log('OK');
