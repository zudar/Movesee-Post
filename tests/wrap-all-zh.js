/* 兜底：把 app.js 中剩余的中文单引号字面量全部包进 T()，用于逻辑判断的黑名单除外 */
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'app.js');
let src = fs.readFileSync(f, 'utf8');

const BLACK = new Set([
  '未命名请求', '前置脚本', '不保存关闭', '关闭', '取消', '集合', '请求',
  '定时请求', '冒烟集合', '订单创建', '订单创建-改', '保存测试改名', '中文姓名'
]);

const re = /'((?:[^'\\\n]|\\.)*)'/g;
const wrapped = [];
let out = '';
let last = 0;
let m;
while ((m = re.exec(src))) {
  const body = m[1];
  if (!/[\u4e00-\u9fa5]/.test(body)) continue;
  if (BLACK.has(body)) continue;
  // 跳过已是 T('x') / TF('x', ...) 的
  const before = src.slice(Math.max(0, m.index - 3), m.index);
  if (/T\($/.test(before)) continue;
  out += src.slice(last, m.index) + 'T(' + m[0] + ')';
  last = m.index + m[0].length;
  wrapped.push(body);
}
out += src.slice(last);
fs.writeFileSync(f, out, 'utf8');
const uniq = [...new Set(wrapped)];
fs.writeFileSync(path.join(__dirname, 'wrapped-zh.json'), JSON.stringify(uniq, null, 1), 'utf8');
console.log('WRAPPED ' + wrapped.length + ' uniq ' + uniq.length);
