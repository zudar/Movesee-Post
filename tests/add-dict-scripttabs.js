const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'i18n.js');
let s = fs.readFileSync(f, 'utf8');
const P = [
  ['设置脚本', 'Scripts'],
  ['设置脚本…', 'Scripts…'],
  ['原始 JSON', 'Raw JSON'],
  ['格式化', 'Beautify'],
  ['填入示例', 'Fill example'],
  ['命令行', 'Command line'],
  ['请求前 / 请求后', 'pre-request / post-response'],
  [
    '这里改过的请求头 / 环境变量会交给下一段脚本；返回的 request 就是最终要发的请求。',
    'Headers / env values changed here are passed to the next script; the returned request is what gets sent.'
  ],
  [
    '请求自己的后置脚本先执行，返回值会以 <code>prev</code> 传进来。',
    'The request\u2019s own post-response script runs first and its return value arrives as <code>prev</code>.'
  ],
  [
    'Windows 下以 PowerShell 执行；请求前用 <code>{reqData}</code> / <code>{reqDataFile}</code> 传请求 JSON，stdout 打印 <code>{"request":{…},"query":{…},"env":{…}}</code> 即可改请求与环境变量。',
    'Runs through PowerShell on Windows; for pre-request use <code>{reqData}</code> / <code>{reqDataFile}</code> to pass the request JSON, and print <code>{"request":{…},"query":{…},"env":{…}}</code> to stdout to change the request and env vars.'
  ],
  [
    'Windows 下以 PowerShell 执行；请求后用 <code>{resData}</code> / <code>{resDataFile}</code> 传响应 JSON，stdout 打印 <code>{"env":{…}}</code> 可写回环境变量。',
    'Runs through PowerShell on Windows; for post-response use <code>{resData}</code> / <code>{resDataFile}</code> to pass the response JSON, and print <code>{"env":{…}}</code> to stdout to write env vars back.'
  ]
];
const lines = P.map(([k, v]) => '    ' + JSON.stringify(k) + ': ' + JSON.stringify(v) + ',');
const anchor = "    '示例集合': 'Example collection',";
if (s.indexOf(anchor) < 0) throw new Error('anchor');
s = s.replace(anchor, lines.join('\n') + '\n' + anchor);
fs.writeFileSync(f, s, 'utf8');
console.log('added ' + P.length);
