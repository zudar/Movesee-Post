const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'i18n.js');
let s = fs.readFileSync(f, 'utf8');
const block = `    /* —— 命令行 / 外部脚本 —— */
    '<b>命令行</b>在 Windows 上以 PowerShell 执行（超时 20 秒），可以直接调用 python / node 等外部程序。':
      '<b>Commands</b> run through PowerShell on Windows (20s timeout) and can call python / node directly. ',
    '两个阶段的传参标记不同：<b>请求前</b>用 <code>{reqData}</code>（请求参数 JSON），<b>请求后</b>用 <code>{resData}</code>（应答结果 JSON）；数据较大时改用 <code>{reqDataFile}</code> / <code>{resDataFile}</code>（临时文件路径）。':
      'Placeholders differ per phase: <b>pre-request</b> uses <code>{reqData}</code> (request JSON), <b>post-response</b> uses <code>{resData}</code> (response JSON); for large payloads use <code>{reqDataFile}</code> / <code>{resDataFile}</code> (temp file paths). ',
    '外部脚本往 stdout 打印 JSON 就能改请求：<code>{"request":{"url","method","headers","cookies","body"},"query":{...},"env":{...}}</code>；请求后打印 <code>{"env":{...}}</code> 即写回环境变量（标「脚本」并记入历史）。':
      'An external script changes the request by printing JSON to stdout: <code>{"request":{"url","method","headers","cookies","body"},"query":{...},"env":{...}}</code>; a post script printing <code>{"env":{...}}</code> writes environment variables back (marked “script” and recorded in history). ',
    '示例见 examples\\\\python-scripts 目录。': 'See the examples\\\\python-scripts folder for working samples.',
    '{reqData}（请求前用）': '{reqData} (pre-request)',
    '{resData}（请求后用）': '{resData} (post-response)',
    '{reqData} → 请求参数 JSON；数据大用 {reqDataFile} 传临时文件路径':
      '{reqData} → request JSON; use {reqDataFile} for large payloads',
    '{resData} → 应答结果 JSON；数据大用 {resDataFile} 传临时文件路径':
      '{resData} → response JSON; use {resDataFile} for large payloads',
    '请求前脚本': 'Pre-request script',
    '请求后脚本': 'Post-response script',
    '请求前命令行': 'Pre-request command',
    '请求后命令行': 'Post-response command',
`;
const anchor = "    '示例集合': 'Example collection',";
if (s.indexOf(anchor) < 0) { console.log('ANCHOR MISSING'); process.exit(1); }
s = s.replace(anchor, block + anchor);
fs.writeFileSync(f, s, 'utf8');
console.log('OK');
