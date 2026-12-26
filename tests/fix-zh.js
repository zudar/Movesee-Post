/* 精确替换剩余的中文 UI 片段（逐条断言，缺一报错） */
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'renderer', 'app.js');
let src = fs.readFileSync(file, 'utf8');

const pairs = [
  ["text: '取消'", "text: T('取消')", 0],
  ["text: '生成文档'", "text: T('生成文档')", 0],
  ["go.textContent = '生成文档'", "go.textContent = T('生成文档')", 0],
  ["go.textContent = '生成中…'", "go.textContent = T('生成中…')", 0],
  ["text: 'cURL 命令'", "text: T('cURL 命令')", 1],
  ["el('label', { text: '文档格式' }),", "el('label', { text: T('文档格式') }),", 1],
  ["el('label', { text: '文档标题' }),", "el('label', { text: T('文档标题') }),", 1],
  ["title: '从 cURL 导出接口文档'", "title: T('从 cURL 导出接口文档')", 1],
  ["titleInput.value = 'API 接口文档';", "titleInput.value = T('API 接口文档');", 1],
  ["title: title.value || 'API 接口文档'", "title: title.value || T('API 接口文档')", 1],
  ["title: titleInput.value || 'API 接口文档'", "title: titleInput.value || T('API 接口文档')", 1]
];

let bad = [];
for (const [a, b, expect] of pairs) {
  const n = src.split(a).length - 1;
  if (expect && n !== expect) bad.push(a + ' -> found ' + n + ', want ' + expect);
  if (!n) bad.push('MISS: ' + a);
  src = src.split(a).join(b);
}
if (bad.length) {
  console.log('FAILED\n' + bad.join('\n'));
  process.exit(1);
}
fs.writeFileSync(file, src, 'utf8');
console.log('OK');
