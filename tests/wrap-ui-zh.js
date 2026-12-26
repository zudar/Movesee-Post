/* 把 UI 文案的中文字面量包进 T() 并输出词条，供 i18n EN 表追加 */
const fs = require('fs');
const path = require('path');

const pairs = [
  // Mock 数据类型
  ['中文姓名', 'Chinese name'],
  ['英文姓名', 'English name'],
  ['手机号', 'Phone number'],
  ['邮箱', 'Email'],
  ['身份证号', 'ID number'],
  ['地址', 'Address'],
  ['公司名', 'Company name'],
  ['城市', 'City'],
  ['国家', 'Country'],
  ['银行卡号', 'Bank card number'],
  ['IP 地址', 'IP address'],
  ['日期（YYYY-MM-DD）', 'Date (YYYY-MM-DD)'],
  ['时间（HH:mm:ss）', 'Time (HH:mm:ss)'],
  ['日期时间', 'Date & time'],
  ['时间戳（秒）', 'Timestamp (seconds)'],
  ['整数', 'Integer'],
  ['小数', 'Decimal'],
  ['布尔值', 'Boolean'],
  ['颜色（#hex）', 'Color (#hex)'],
  ['网址', 'URL'],
  ['图片 URL', 'Image URL'],
  ['英文单词', 'English word'],
  ['句子', 'Sentence'],
  ['段落', 'Paragraph'],
  ['MD5 哈希', 'MD5 hash'],
  ['自定义规则', 'Custom rule'],
  ['数据类型', 'Data type'],
  ['语言', 'Language'],
  ['英文', 'English'],
  ['中文', 'Chinese'],
  ['重新生成', 'Regenerate'],
  ['参数：', 'Parameters: '],
  ['MOCK 自定义', 'MOCK custom'],
  ['查询参数', 'Query params'],
  ['表单参数', 'Form params'],
  ['（未命名）', '(unnamed)'],
  ['(根)', '(root)'],
  [
    '启用后，参数值会在<b>每次发送请求时</b>重新随机生成，不参与固定值发送。<br>',
    'When enabled, the value is regenerated <b>on every send</b> and is not sent as a fixed value.<br>'
  ],
  [
    '自定义规则支持占位符：<code>{name}</code> <code>{nameEn}</code> <code>{phone}</code> <code>{email}</code> <code>{id}</code> ',
    'Custom rules support placeholders: <code>{name}</code> <code>{nameEn}</code> <code>{phone}</code> <code>{email}</code> <code>{id}</code> '
  ],
  // 文档导出模板
  ['# API 接口文档', '# API Reference'],
  ['### 说明', '### Description'],
  ['### 请求参数', '### Request parameters'],
  ['### 请求头', '### Request headers'],
  ['### 请求体示例', '### Request body example'],
  ['### 请求示例（cURL）', '### Request example (cURL)'],
  ['### 响应字段', '### Response fields'],
  ['### 响应示例', '### Response example'],
  ['| 项目 | 内容 |', '| Item | Content |'],
  ['| 接口名称 | ', '| API name | '],
  ['| 请求方法 | `', '| Method | `'],
  ['| 请求地址 | `', '| Endpoint | `'],
  ['| 预期状态 | `', '| Expected status | `'],
  [
    '| 参数名 | 类型 | 必填 | 示例值 | 说明 |',
    '| Parameter | Type | Required | Example | Description |'
  ],
  ['| 字段名称 | 类型 | 值 |', '| Field | Type | Value |'],
  ['由 MiniPost', 'Exported by MoveSee Post'],
  ['请求示例（cURL）', 'Request example (cURL)'],
  ['原始请求头', 'Raw request headers'],
  // 历史 / 标签
  ['保存并关闭', 'Save and close'],
  ['重命名标签', 'Rename tab'],
  ['标签名称', 'Tab name'],
  ['重命名这条历史请求', 'Rename this history entry'],
  ['名称（回车确认）', 'Name (press Enter to confirm)'],
  [' 副本', ' copy'],
  [' 条记录', ' entries'],
  [' 个环境', ' environments'],
  [' · 当前环境', ' · active environment'],
  [' 个变量）', ' variables)'],
  // 环境面板说明
  [
    '选中上方一个环境进行编辑。<br>请求 URL / Params / Headers / Body / 认证 / 脚本里都可以写 <code>{{变量名}}</code> 引用当前环境的变量；',
    'Select an environment above to edit it.<br>You can write <code>{{variable}}</code> in the request URL / Params / Headers / Body / Auth / Scripts to reference a variable of the active environment; '
  ],
  [
    '变量值本身也能写 <code>{{其他变量}}</code>，会自动递归展开。<br>内置变量：<code>{{$timestamp}}</code>、<code>{{$guid}}</code>、<code>{{$randomInt}}</code>、<code>{{$isoTimestamp}}</code>。',
    'A value may itself contain <code>{{anotherVariable}}</code> and is expanded recursively.<br>Built-in variables: <code>{{$timestamp}}</code>, <code>{{$guid}}</code>, <code>{{$randomInt}}</code>, <code>{{$isoTimestamp}}</code>.'
  ],
  ['↻ 刷新', '↻ Refresh'],
  // 请求头 / 响应提示
  ['请求头：使用实际发出的原始报文头 ', 'Headers: raw headers actually sent '],
  [' 个（含自动补齐与脚本修改）', ' (auto-added and script-modified included)'],
  ['请求头：当前请求 ', 'Headers: current request '],
  [
    ' 个（Headers 分页 + 认证 + Content-Type 推断）· 发送一次后可生成真实报文头',
    ' (Headers tab + auth + inferred Content-Type) · send once to capture the real raw headers'
  ],
  [' 个响应头（原始格式，未改写）', ' response headers (raw, unmodified)'],
  ['… 还有 ', '… and '],
  [' 项未显示', ' more not shown'],
  ['（multipart/form-data，含 ', '(multipart/form-data with '],
  [' 个字段）', ' fields)'],
  ['（二进制文件：', '(binary file: '],
  ['（二进制响应，', '(binary response, '],
  ['），请查看「预览」标签。', '), see the Preview tab.'],
  ['未知类型', 'unknown type'],
  [' 解码', ' decoding'],
  // WebSocket
  ['主动断开连接', 'Disconnect'],
  ['连接已关闭（code ', 'Connection closed (code '],
  ['输入 ', 'Enter the '],
  [' 或 ', ' or '],
  [' 地址后点「连接」', ' address and click Connect'],
  // 导入 / curl
  ['不是 curl 命令（需以 curl 开头）', 'Not a curl command (must start with "curl")'],
  ['参数 ', 'Parameter '],
  [' 缺少取值', ' is missing its value'],
  ['没解析到 URL，请检查命令是否完整', 'No URL parsed — check whether the command is complete'],
  ['导入的集合', 'Imported collections'],
  ['导入的变量', 'Imported variables'],
  [
    '无法识别的 JSON（支持 Postman v2.1 集合 / MoveSee Post 导出）',
    'Unrecognized JSON (supports Postman v2.1 collections / MoveSee Post exports)'
  ],
  ['内容为空', 'is empty'],
  ['读取剪贴板', 'Read from clipboard'],
  [' 内', ' in '],
  ['-环境变量.json', '-environment.json'],
  [' 个变量到 ', ' variables into '],
  [' 个，更新 ', ', updated '],
  ['个接口', ' APIs'],
  [' 条', ' entries'],
  [' 解析失败，已跳过', ' failed to parse and was skipped'],
  ['✖ 脚本执行有错误', '✖ Script error'],
  ['✓ 脚本已执行', '✓ Script executed'],
  ['（脚本执行完成，没有返回值）', ' (script finished with no return value)'],
  ['查看详情', 'View details'],
  ['失败：', 'Failed: '],
  // 继承脚本说明
  ['继承自集合的脚本：<b>', 'Inherited collection scripts: <b>'],
  ['</b>（前置 ', '</b> (pre '],
  ['，后置 ', ', post '],
  [' 个脚本/命令（无返回值）', ' scripts / commands (no return value)'],
  // 空态
  [
    '点标签栏的',
    'Click '
  ],
  [
    '（或 Ctrl+T）新建一个请求，也可以从左侧集合 / 历史里双击打开',
    ' in the tab bar (or press Ctrl+T) to create a request, or double-click one in Collections / History on the left'
  ],
  ['URL 中可用', 'You can use'],
  ['{{变量}}', '{{variable}}'],
  ['引用环境变量', 'to reference environment variables in the URL'],
  // 主题名
  ['黑色主题', 'Dark theme'],
  ['白色主题', 'Light theme'],
  ['金色主题', 'Gold theme']
];

const f = path.join(__dirname, '..', 'renderer', 'app.js');
let src = fs.readFileSync(f, 'utf8');
const hits = [];
const missed = [];

for (const [zh, en] of pairs) {
  const q = "'" + zh + "'";
  let n = 0;
  let out = '';
  let last = 0;
  let at = src.indexOf(q);
  while (at >= 0) {
    const already = src.slice(at - 2, at) === 'T(';
    out += src.slice(last, at);
    if (already) {
      out += q;
    } else {
      out += 'T(' + q + ')';
      n++;
    }
    last = at + q.length;
    at = src.indexOf(q, last);
  }
  out += src.slice(last);
  if (!n) { missed.push(zh); continue; }
  src = out;
  hits.push([zh, en, n]);
}

fs.writeFileSync(f, src, 'utf8');
fs.writeFileSync(
  path.join(__dirname, 'ui-pairs.json'),
  JSON.stringify(hits.map(([zh, en]) => [zh, en]), null, 0),
  'utf8'
);
console.log('APPLIED ' + hits.length + '  MISSED ' + missed.length);
hits.forEach(([zh, en, n]) => console.log('  x' + n + ' ' + zh));
if (missed.length) console.log('MISSED:\n  ' + missed.join('\n  '));
