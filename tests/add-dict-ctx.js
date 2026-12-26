const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'i18n.js');
let s = fs.readFileSync(f, 'utf8');
const block = `    /* —— 右键菜单 —— */
    '关闭': 'Close',
    '关闭其他': 'Close others',
    '关闭右侧': 'Close to the right',
    '关闭左侧': 'Close to the left',
    '删除环境': 'Delete environment',
    '删除这条记录': 'Delete this entry',
    '另存到集合…': 'Save to collection as…',
    '复制 URL': 'Copy URL',
    '复制为新标签': 'Copy as new tab',
    '复制到可编辑标签': 'Copy to editable tab',
    '复制到新标签': 'Copy to new tab',
    '复制请求': 'Duplicate request',
    '复用标签': 'reuse tab',
    '导出为接口文档…': 'Export as API document…',
    '打开': 'Open',
    '打开并编辑': 'Open and edit',
    '打开（只读快照）': 'Open (read-only snapshot)',
    '查看结果详情': 'View result details',
    '立即发送一次': 'Send once now',
    '设为当前环境': 'Set as active environment',
    '重命名': 'Rename',
    '重命名…': 'Rename…',
    '重命名为…': 'Rename to…',
    '重新发送一次': 'Send again',
    '新建请求': 'New request',
    '新建文件夹': 'New folder',
    '导出集合': 'Export collection',
    '删除集合': 'Delete collection',
    '编辑请求前脚本与命令行…': 'Edit pre-request script & command…',
    '编辑请求后脚本与命令行…': 'Edit post-response script & command…',
    '前置脚本与命令行': ' pre-request script & command',
    '后置脚本与命令行': ' post-response script & command',
    '文件夹': 'Folder',
    '集合': 'Collection',
    '请求前': 'pre-request',
    '请求后': 'post-response',
    '请求前命令行（外部程序，可选）': 'Pre-request command (external program, optional)',
    '请求后命令行（外部程序，可选）': 'Post-response command (external program, optional)',
    '{0}脚本会作用于其下所有请求（{1}），可被请求级脚本继续修改；请求可在「请求设置」里勾「不应用集合脚本」跳过。':
      'The {0} scripts apply to every request under it ({1}) and can be further modified per request; a request can skip them by ticking “Ignore collection / folder scripts & commands” in Options. ',
    '这里改过的请求头 / 环境变量会交给请求自己的前置脚本；返回的 request 就是最终要发的请求。':
      'Headers / env values changed here are passed to the request\\'s own pre-request script; the returned request is what gets sent. ',
    '请求自己的后置脚本先执行，它的返回值会以 <code>prev</code> 传进来，可以据此汇总/落库/校验。':
      'The request\\'s own post-response script runs first and its return value arrives as <code>prev</code> for aggregation / persistence / validation. ',
    '可用 <code>request</code> / <code>response</code> / <code>prev</code> / <code>env</code> / <code>console</code>。':
      'Available globals: <code>request</code> / <code>response</code> / <code>prev</code> / <code>env</code> / <code>console</code>.',
    'Windows 下以 PowerShell 执行，{reqDataFile} 传请求 JSON 临时文件、{resDataFile} 传响应 JSON；stdout 打印 <code>{"request":{...},"query":{...},"env":{...}}</code> 即可改请求与环境变量。':
      'Runs through PowerShell on Windows: {reqDataFile} passes a temp request JSON, {resDataFile} a response JSON; printing <code>{"request":{...},"query":{...},"env":{...}}</code> to stdout changes the request and environment variables.',
    '未定义（{{}} 内的变量在当前环境里找不到）': 'Undefined — this variable does not exist in the current environment',
`;
const anchor = "    '示例集合': 'Example collection',";
if (s.indexOf(anchor) < 0) { console.log('ANCHOR MISSING'); process.exit(1); }
s = s.replace(anchor, block + anchor);
fs.writeFileSync(f, s, 'utf8');
console.log('OK');
