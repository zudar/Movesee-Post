/* 把定时任务列表 / 右键菜单等动态按钮的中文包进 T() */
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'app.js');
let s = fs.readFileSync(f, 'utf8');
const pairs = [
  ["const editBtn = el('button', { class: 'mini-btn', text: '改表达式' });", "const editBtn = el('button', { class: 'mini-btn', text: T('改表达式') });"],
  ["text: cron.enabled ? '暂停' : '启动'", "text: cron.enabled ? T('暂停') : T('启动')"],
  ["const runBtn = el('button', { class: 'mini-btn', text: '立即执行' });", "const runBtn = el('button', { class: 'mini-btn', text: T('立即执行') });"],
  ["const openBtn = el('button', { class: 'mini-btn', text: '打开请求' });", "const openBtn = el('button', { class: 'mini-btn', text: T('打开请求') });"],
  ["const delBtn = el('button', { class: 'mini-btn danger', text: '删除' });", "const delBtn = el('button', { class: 'mini-btn danger', text: T('删除') });"],
  ["const del = el('button', { text: '✕', title: '删除' });", "const del = el('button', { text: '✕', title: T('删除') });"],
  ["{ label: '删除', danger: true, onClick: () => removeItem(item, parentNode.items) }", "{ label: T('删除'), danger: true, onClick: () => removeItem(item, parentNode.items) }"],
  ["cronCbWrap.appendChild(el('span', { text: '启用' }));", "cronCbWrap.appendChild(el('span', { text: T('启用') }));"],
  ["const runNow = el('button', { class: 'mini-btn', text: '立即执行一次' });", "const runNow = el('button', { class: 'mini-btn', text: T('立即执行一次') });"],
  ["const ok = await confirmModal('立即执行', '现在按当前内容执行一次这条请求吗？（不会改动定时配置）');", "const ok = await confirmModal(T('立即执行'), T('现在按当前内容执行一次这条请求吗？（不会改动定时配置）'));"]
];
let bad = [];
for (const [a, b] of pairs) {
  const n = s.split(a).length - 1;
  if (n !== 1) bad.push('found ' + n + ': ' + a);
  s = s.split(a).join(b);
}
if (bad.length) { console.log('FAILED\n' + bad.join('\n')); process.exit(1); }
fs.writeFileSync(f, s, 'utf8');
console.log('OK');
