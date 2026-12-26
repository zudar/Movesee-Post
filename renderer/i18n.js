/* MoveSee Post — 轻量多语言（源文案为中文，en 走字典映射；未收录的文案回退中文） */
(function () {
  const EN = {
    // 顶部 / 通用
    '＋ 新请求': '+ New request',
    '环境变量': 'Environments',
    '导入': 'Import',
    '导出': 'Export',
    '设置': 'Settings',
    '集合': 'Collections',
    '历史': 'History',
    '我的集合': 'My collections',
    '＋ 集合': '+ Collection',
    '搜索集合与请求…': 'Search collections & requests…',
    '历史记录': 'History',
    '导出文档': 'Export doc',
    'cURL→文档': 'cURL→Doc',
    '清空': 'Clear',
    '没有打开的请求': 'No request open',
    '点标签栏的 ＋（或 Ctrl+T）新建一个请求，也可以从左侧集合 / 历史里双击打开':
      'Click + (or Ctrl+T) to create a request, or double-click one in collections / history.',
    '发送': 'Send',
    '保存': 'Save',
    '认证': 'Auth',
    '脚本': 'Scripts',
    '请求设置': 'Options',
    '请求头': 'Request headers',
    '‹/› 代码': '‹/› Code',
    '尚未发送请求': 'No request sent yet',
    '复制': 'Copy',
    '保存到文件': 'Save to file',
    '下载': 'Download',
    '美化': 'Pretty',
    '原始': 'Raw',
    '预览': 'Preview',
    '响应头': 'Response headers',
    '重定向': 'Redirects',
    '准备就绪': 'Ready',
    '发送请求': 'send request',
    '保存到集合': 'save to collection',
    '新建标签': 'new tab',
    'URL 中可用 {{变量}} 引用环境变量': 'Use {{variable}} in the URL to reference environment variables',
    '输入要发送的消息，Ctrl+Enter 发送': 'Message to send, Ctrl+Enter to send',
    '清空记录': 'Clear log',
    '＋ 环境': '+ Environment',
    '＋ 变量': '+ Variable',
    '收起面板': 'Collapse panel',
    '当前环境': 'Active',
    '设为当前': 'Set active',
    '当前生效：': 'Active: ',
    '未选择当前环境（{{变量}} 不会被替换）': 'No active environment ({{var}} will not resolve)',
    '变量名': 'Name',
    '变量值（可用 {{变量}} 引用）': 'Value ({{var}} references allowed)',
    '操作': 'Actions',
    '＋ 变量名': '+ name',
    '变量值': 'value',
    '系统变量': 'System variables',
    '系统变量（内置）': 'System variables (built-in)',
    '展开': 'Expand',
    '折叠': 'Collapse',
    // 设置
    '全局设置': 'Settings',
    '默认超时 (ms)': 'Default timeout (ms)',
    '跟随重定向': 'Follow redirects',
    '自动跟随 301/302/307/308': 'Follow 301/302/307/308 automatically',
    'HTTPS 证书校验': 'Verify HTTPS certificate',
    '关闭可访问自签名证书的测试环境': 'Turn off to reach self-signed test environments',
    '历史记录上限': 'History limit',
    '数据保存在本机，路径可用下方按钮查看。': 'Data is stored locally; the button below opens the folder.',
    '打开数据目录': 'Open data folder',
    // ===== 请求设置页 =====
    '超时 (ms)': 'Timeout (ms)',
    '留空使用全局': 'Blank = global',
    '默认（全局：{0}）': 'Default (global: {0})',
    '跟随': 'Follow',
    '不跟随': 'Do not follow',
    '校验': 'Verify',
    '不校验': 'Do not verify',
    '不校验（跳过自签名证书错误）': 'Do not verify (skip self-signed errors)',
    '不应用集合 / 文件夹的脚本与命令行（只跑本请求自己的）':
      'Ignore collection / folder scripts & commands (run only this request’s)',
    '当前：<b>已关闭</b>集合脚本，只执行本请求的前置/后置脚本。':
      'Now: collection scripts are <b>disabled</b>; only this request’s pre/post scripts run.',
    '当前：只执行<b>本请求自己的</b>脚本（这条请求不在集合里，或集合/文件夹没有脚本）。':
      'Now: only <b>this request’s own</b> scripts run (it is not in a collection, or the collection/folder has none).',
    '当前：执行顺序 <b>{0}</b>；集合前置脚本改过的请求头与环境变量会交给本请求脚本继续处理，后置脚本则按相反顺序把返回值用 <code>prev</code> 逐级传回集合脚本（本次共 {1} 段脚本）。':
      'Now: order <b>{0}</b>. Headers/env changed by collection pre-scripts are passed on to this request; post-scripts return values back through <code>prev</code> in reverse order ({1} scripts in total).',
    '本请求': 'this request',
    // ===== cron =====
    '5 段：分 时 日 月 周 / 6 段：秒 分 时 日 月 周':
      '5 fields: min hour day month weekday / 6 fields: sec min hour day month weekday',
    '表达式需要 5 段（分 时 日 月 周）或 6 段（秒 分 时 日 月 周）':
      'Expression needs 5 fields (min hour day month weekday) or 6 fields (sec min hour day month weekday)',
    '解析：<b>{0}</b>': 'Parse: <b>{0}</b>',
    '（未启用，勾上「启用」才会自动执行）': ' (disabled — tick Enable to run automatically)',
    '下次执行：{0}': 'Next run: {0}',
    '上次自动执行：{0}': 'Last automatic run: {0}',
    '还没有自动执行过。应用运行时后台每秒检查一次（支持秒级），执行结果会写入历史。':
      'Not run automatically yet. The scheduler checks every second while the app is running; results go to history.',
    '每 {0} 秒': 'Every {0}s',
    '每分钟': 'Every minute',
    '每 {0} 分钟': 'Every {0} min',
    '每小时第 {0} 分': 'At minute {0} of every hour',
    '每天 {0}': 'Daily at {0}',
    '工作日 {0}': 'Weekdays at {0}',
    '每{0} {1}': 'Every {0} at {1}',
    '按表达式执行（秒级）': 'Custom schedule (second-level)',
    '按表达式执行': 'Custom schedule',
    '周日': 'Sun',
    '周一': 'Mon',
    '周二': 'Tue',
    '周三': 'Wed',
    '周四': 'Thu',
    '周五': 'Fri',
    '周六': 'Sat',
    '失败': 'failed',
    '表达式不合法：5 段 <code>分 时 日 月 周</code>（如 <code>*/5 * * * *</code>）或 6 段 <code>秒 分 时 日 月 周</code>（如 <code>*/10 * * * * *</code> 每 10 秒）':
      'Invalid expression: 5 fields <code>min hour day month weekday</code> (e.g. <code>*/5 * * * *</code>) or 6 fields <code>sec min hour day month weekday</code> (e.g. <code>*/10 * * * * *</code> every 10s)',
    '表达式不合法（支持 5 段或 6 段）': 'Invalid expression (5 or 6 fields)',
    '已保存定时表达式：{0}': 'Schedule saved: {0}',
    '表达式不合法，先修正再来启用': 'Fix the expression before enabling',
    '定时已启用：{0}': 'Schedule enabled: {0}',
    // ===== 定时任务管理 =====
    '暂无定时任务：在下方选一个请求添加，或在请求设置的「定时执行（cron）」里启用。':
      'No scheduled tasks yet: pick a request below to add one, or enable “Schedule (cron)” in request Options.',
    '下次 {0}': 'Next {0}',
    '下次 —': 'next —',
    '上次 {0}': 'Last {0}',
    '· 失败': '· failed',
    '修改定时表达式 · {0}': 'Edit schedule · {0}',
    '已更新：{0}': 'Updated: {0}',
    '已启动：{0}': 'Started: {0}',
    '已暂停：{0}': 'Paused: {0}',
    '删除定时任务': 'Delete scheduled task',
    '只删掉这条请求的定时配置（表达式与启用状态），请求本身和脚本都保留。继续？':
      'Only the schedule (expression + enabled state) is removed; the request and its scripts stay. Continue?',
    '已删除定时任务': 'Scheduled task deleted',
    '任务已添加并启动：{0}': 'Task added and started: {0}',
    '根目录': 'Root',
    '表达式不合法，先改表达式再启动': 'Invalid expression — fix it before starting',
    // ===== 其它高频文案 =====
    '无环境': 'No environment',
    'Header 名': 'Header name',
    'Header 值': 'Header value',
    '这条记录里没有报文头': 'No raw headers were recorded for this entry',
    '还没有发送请求': 'No request sent yet',
    '旧版本保存的历史记录没有包含报文头，重新发送一次即可看到':
      'Older history entries did not store raw headers — resend once to capture them',
    '点击「发送」后即可看到真实的原始请求头': 'Send once to see the real raw request headers',
    '复制全部': 'Copy all',
    '已复制请求头': 'Headers copied',
    '复制失败': 'Copy failed',
    '文本': 'Text',
    '文件': 'File',
    '选择文件…': 'Choose file…',
    'Mock 数据（生成随机/常用信息）': 'Mock data (random / common values)',
    '先填写参数名，再设置 Mock 数据': 'Fill in the key before setting mock data',
    '已格式化': 'Formatted',
    '格式化失败：内容不是合法 JSON': 'Format failed: not valid JSON',
    '未选择文件': 'No file selected',
    '无认证': 'No auth',
    '认证类型': 'Auth type',
    '粘贴 token 或 {{token}}': 'Paste a token or {{token}}',
    '用户名': 'Username',
    '密码': 'Password',
    'Key 名称': 'Key name',
    'Key 值': 'Key value',
    '值或 {{变量}}': 'Value or {{variable}}',
    '添加到': 'Add to',
    'URL 查询参数': 'URL query params',
    '已写入环境变量 token': 'Written to environment variable token',
    'WebSocket 地址，例如 wss://echo.websocket.events': 'WebSocket URL, e.g. wss://echo.websocket.events',
    '历史快照只读：要改请点上方「复制到可编辑标签」':
      'Snapshot is read-only: use “Copy to editable tab” above to edit',
    '历史快照只读：WS 记录不可再次连接': 'Snapshot is read-only: a WS log cannot be reconnected',
    '历史快照不可覆盖保存，可用「另存到集合…」': 'Snapshots cannot be overwritten; use “Save to collection…”',
    '保存到集合 (Ctrl+S)': 'Save to collection (Ctrl+S)',
    '删除这条历史记录': 'Delete this history entry',
    '复用标签': 'reuse tab',
    '复制为新标签': 'copy as new tab',
    '已复制到可编辑标签': 'Copied to an editable tab',
    '已复制为可编辑标签，改完记得保存到集合':
      'Copied to an editable tab — remember to save it to the collection',
    'URL 已复制': 'URL copied',
    '已显示该次请求的历史结果': 'Showing the result recorded for this entry',
    '已打开这条历史快照（只读），要改请点标题条上的「复制到可编辑标签」':
      'Snapshot opened (read-only) — use “Copy to editable tab” in the banner to edit',
    '已删除这条历史记录': 'History entry deleted',
    '已在资源管理器中打开：{0}': 'Opened in Explorer: {0}',
    '打开目录失败：{0}': 'Failed to open folder: {0}',
    '未知错误': 'unknown error',
    '在资源管理器中打开并选中 minipost-data.json': 'Open the data folder and select minipost-data.json',
    '复制代码': 'Copy code',
    '已复制到剪贴板': 'Copied to clipboard',
    '生成调用代码': 'Generate code',
    '超时': 'Timeout',
    '当前请求': 'Current request',
    '未命名': 'Untitled',
    '前置脚本': 'Pre-request script',
    '后置脚本': 'Post-response script',
    '前置命令': 'Pre-request command',
    '后置命令': 'Post-response command',
    '知道了': 'Got it',
    '脚本执行结果': 'Script output',
    '已复制': 'Copied',
    '请先输入请求 URL': 'Enter the request URL first',
    '请求失败': 'Request failed',
    '脚本执行失败': 'Script failed',
    '执行失败': 'Failed',
    '输出': 'Output',
    '请先输入 WebSocket 地址': 'Enter the WebSocket URL first',
    '正在连接': 'Connecting',
    '请先点击「连接」建立 WebSocket': 'Click “Connect” to open the WebSocket first',
    '发送失败': 'Send failed',
    '↑ 发送': '↑ send',
    '↓ 接收': '↓ receive',
    '✖ 错误': '✖ error',
    'ⓘ 系统': 'ⓘ system',
    '· 系统': '· system',
    'WS 已连接': 'WS connected',
    'WS 连接中…': 'WS connecting…',
    'WS 未连接': 'WS not connected',
    'WebSocket 未连接': 'WebSocket is not connected',
    '连接成功后，在下方输入框发送消息': 'Once connected, send messages from the box below',
    '握手头可在 Headers 里配置，前置脚本同样生效':
      'Handshake headers can be set in Headers; pre-request scripts apply too',
    '二进制响应不做文本解码': 'Binary responses are not text-decoded',
    '已按 {0} 解码': 'Decoded as {0}',
    '重新解码失败：{0}': 'Re-decode failed: {0}',
    '（空响应体）': '(empty response body)',
    '（二进制内容，已跳过）': '(binary content, skipped)',
    '（二进制内容）': '(binary content)',
    '已复制响应头': 'Response headers copied',
    '没有发生重定向': 'No redirects happened',
    '该类型暂不支持预览。': 'Preview is not available for this type.',
    '✖ 失败': '✖ failed',
    '结果': 'Result',
    '错误：': 'Error: ',
    '（未记录结果）': '(no result recorded)',
    '历史请求结果': 'History result',
    '还没有集合，点右上角「＋ 集合」新建。': 'No collections yet — click “+ Collection” at the top right.',
    '可拖动排序；双击重命名': 'Drag to reorder; double-click to rename',
    '在此集合下新建请求': 'New request in this collection',
    '已新建请求，编辑后点「保存」': 'Request created — edit it and click Save',
    '导出该集合': 'Export this collection',
    '定时执行：': 'Schedule: ',
    '在此编写 JavaScript': 'Write JavaScript here',
    '文件夹': 'Folder',
    '脚本已保存': 'Script saved',
    '保存到': 'Save to',
    '保存请求到集合': 'Save request to collection',
    '已保存：{0}': 'Saved: {0}',
    '还没有环境，点右上「＋ 环境」新建': 'No environments yet — click “+ Environment” at the top right',
    '重命名环境': 'Rename environment',
    '还没有历史值': 'No value history yet',
    '（空）': '(empty)',
    ' · 脚本': ' · script',
    ' · 同步': ' · synced',
    '当前环境变量 · ↑↓ 选择 · Enter 插入 · Esc 关闭':
      'Environment variables · ↑↓ to move · Enter to insert · Esc to close',
    '未定义': 'undefined',
    '点击复制': 'Click to copy',
    '这个值由请求前后脚本设置': 'This value was set by a pre/post script',
    '变量值历史（点击可回滚）': 'Value history (click to roll back)',
    '已回滚为：{0}': 'Rolled back to: {0}',
    '同步到其他环境': 'Sync to other environments',
    '删除变量': 'Delete variable',
    '只有一个环境，无需同步': 'Only one environment — nothing to sync',
    '已有同名变量': 'Existing variable',
    '将新增': 'Will be added',
    '全选': 'Select all',
    '取消全选': 'Clear selection',
    '要同步的值': 'Values to sync',
    '同步到': 'Sync to',
    '同步': 'Sync',
    '同步变量到其他环境': 'Sync variables to other environments',
    '变量名不能为空': 'Variable name cannot be empty',
    '请选择至少一个目标环境': 'Pick at least one target environment',
    '已同步到 {0} 个环境': 'Synced to {0} environment(s)',
    '导入请求 / 集合': 'Import requests / collections',
    'JSON / 文本': 'JSON / text',
    '所有文件': 'All files',
    '读取失败：{0}': 'Read failed: {0}',
    '剪贴板为空': 'Clipboard is empty',
    '浏览器不允许读取剪贴板，请手动粘贴': 'Clipboard access is blocked here; paste manually',
    '导入失败：{0}': 'Import failed: {0}',
    '已切换环境': 'Environment switched',
    '没有可导出的集合': 'No collections to export',
    'MoveSee Post 全部集合': 'All MoveSee Post collections',
    '清空历史': 'Clear history',
    '确定清空全部历史记录吗？': 'Clear all history entries?',
    '已清空历史': 'History cleared',
    '新建环境': 'New environment',
    '新环境': 'New environment',
    '环境名称': 'Environment name',
    '先选中一个环境再导出': 'Select an environment before exporting',
    '这个环境还没有变量': 'This environment has no variables yet',
    '先选中要导入到的环境': 'Select the target environment first',
    '先新建或选中一个环境': 'Create or select an environment first',
    '清空请求': 'Clear request',
    '确定清空当前标签的请求内容吗？': 'Clear the request content in this tab?',
    'WebSocket 消息已复制': 'WebSocket message copied',
    '响应已复制': 'Response copied',
    '还没有可下载的 WebSocket 消息': 'No WebSocket messages to download',
    '还没有可下载的响应': 'No response to download',
    '下载失败：{0}': 'Download failed: {0}',
    '连接成功': 'Connected',
    "每行一条 cURL（也支持 \\ 续行的多行命令），例如：\ncurl -X POST 'https://api.example.com/orders' -H 'Content-Type: application/json' -d '{\"amount\":299}'":
      "One cURL per line (\\ line continuation supported), e.g.\ncurl -X POST 'https://api.example.com/orders' -H 'Content-Type: application/json' -d '{\"amount\":299}'",
    "PowerShell 命令，例如：Write-Output '{reqData}'":
      "PowerShell command, e.g. Write-Output '{reqData}'",
    '例如：order_{int:1000-9999}_{date}': 'e.g. order_{int:1000-9999}_{date}',
    '文档标题': 'Document title',
    '秒 分 时 日 月 周': 'sec min hour day month weekday',
    'Header 名称': 'Header name',
    '标签 {0} 有未保存的修改，关闭前要保存吗？': 'Tab “{0}” has unsaved changes. Save before closing?',
    '这 {0} 个标签有未保存的修改：{1}，关闭前要保存吗？':
      '{0} tabs have unsaved changes: {1}. Save before closing?',
    ' 等': ' …',
    '未归入集合的标签会打开「保存到集合」对话框，取消即保持标签不关闭。':
      'Tabs that are not in a collection open the “Save to collection” dialog; cancel keeps them open.',
    '（双击重命名）': ' (double-click to rename)',
    '共 {0} 次请求（含重定向跳转）': '{0} requests in total (including redirects)',
    '关闭标签': 'Close tab',
    '历史快照（只读）': 'History snapshot (read-only)',
    '有未保存的修改': 'Unsaved changes',
    '全部保存并关闭': 'Save all & close',
    '不保存关闭': 'Close without saving',
    /* —— toast 与脚本/导出提示 —— */
    '下载失败：': 'Download failed: ',
    '任务已添加并启动：': 'Task added and started: ',
    '历史记录为空，先发几个请求吧': 'History is empty — send a request first',
    '定时已启用：': 'Schedule enabled: ',
    '定时已暂停': 'Schedule paused',
    '定时执行失败：': 'Scheduled run failed: ',
    '定时执行完成：': 'Scheduled run finished: ',
    '导入失败：': 'Import failed: ',
    '导出失败：': 'Export failed: ',
    '已下载到 ': 'Downloaded to ',
    '已从 cURL 导入请求': 'Request imported from cURL',
    '已保存「': 'Saved “',
    '已保存到 ': 'Saved to ',
    '已保存到集合：': 'Saved to collection: ',
    '已保存定时表达式：': 'Schedule expression saved: ',
    '已保存：': 'Saved: ',
    '已切到该次请求的历史标签': 'Switched to the history tab of that request',
    '已切换到': 'Switched to ',
    '已同步到 ': 'Synced to ',
    '已启动：': 'Started: ',
    '已回滚为：': 'Rolled back to: ',
    '已在资源管理器中打开：': 'Opened in file explorer: ',
    '已填入请求前命令行': 'Filled into the pre-request command',
    '已填入请求后命令行': 'Filled into the post-response command',
    '已导入请求：': 'Request imported: ',
    '已导入集合：': 'Collection imported: ',
    '已导入：新增 ': 'Imported: added ',
    '已导出 ': 'Exported ',
    '已导出 Markdown：': 'Exported Markdown: ',
    '已导出 Word：': 'Exported Word: ',
    '已导出到 ': 'Exported to ',
    '已打开这条历史快照（只读），要改请点标题条上的「复制到可编辑标签」':
      'Opened this history snapshot (read-only). To edit it, use “Copy to editable tab” in the banner.',
    '已执行 ': 'Ran ',
    '已按 ': 'Decoded with ',
    '已暂停：': 'Paused: ',
    '已更新：': 'Updated: ',
    '已移动到 ': 'Moved to ',
    '已重命名：': 'Renamed: ',
    '打开目录失败：': 'Failed to open folder: ',
    '执行失败：': 'Run failed: ',
    '执行完成：': 'Run finished: ',
    '文档已保存，但自动打开失败：': 'Document saved, but could not open it: ',
    '无法识别文件内容：需要 JSON 数组 / {变量:值} 对象 / KEY=VALUE 文本':
      'Unrecognized content: expected a JSON array, a {name: value} object, or KEY=VALUE lines',
    '没有可导出的记录': 'No records to export',
    '没有解析成功的 cURL 命令': 'No cURL command could be parsed',
    '表达式不合法': 'Invalid expression',
    '设置已保存': 'Settings saved',
    '请先粘贴至少一条 cURL 命令': 'Paste at least one cURL command first',
    '请选择一个请求': 'Pick a request',
    '读取失败：': 'Read failed: ',
    '重新解码失败：': 'Re-decode failed: ',
    '顺序已调整': 'Order updated',
    '（含 ': '(incl. ',
    /* —— 导出 / cURL 导入对话框 —— */
    '导出 API 说明文档': 'Export API document',
    /* —— 命令行 / 外部脚本 —— */
    '<b>命令行</b>在 Windows 上以 PowerShell 执行（超时 20 秒），可以直接调用 python / node 等外部程序。':
      '<b>Commands</b> run through PowerShell on Windows (20s timeout) and can call python / node directly. ',
    '两个阶段的传参标记不同：<b>请求前</b>用 <code>{reqData}</code>（请求参数 JSON），<b>请求后</b>用 <code>{resData}</code>（应答结果 JSON）；数据较大时改用 <code>{reqDataFile}</code> / <code>{resDataFile}</code>（临时文件路径）。':
      'Placeholders differ per phase: <b>pre-request</b> uses <code>{reqData}</code> (request JSON), <b>post-response</b> uses <code>{resData}</code> (response JSON); for large payloads use <code>{reqDataFile}</code> / <code>{resDataFile}</code> (temp file paths). ',
    '外部脚本往 stdout 打印 JSON 就能改请求：<code>{"request":{"url","method","headers","cookies","body"},"query":{...},"env":{...}}</code>；请求后打印 <code>{"env":{...}}</code> 即写回环境变量（标「脚本」并记入历史）。':
      'An external script changes the request by printing JSON to stdout: <code>{"request":{"url","method","headers","cookies","body"},"query":{...},"env":{...}}</code>; a post script printing <code>{"env":{...}}</code> writes environment variables back (marked “script” and recorded in history). ',
    '示例见 examples\\python-scripts 目录。': 'See the examples\\python-scripts folder for working samples.',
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
    '填入到对应命令行': 'Fill into the command field',
    /* —— 右键菜单 —— */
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
    '请求前': 'pre-request',
    '请求后': 'post-response',
    '请求前命令行（外部程序，可选）': 'Pre-request command (external program, optional)',
    '请求后命令行（外部程序，可选）': 'Post-response command (external program, optional)',
    '{0}脚本会作用于其下所有请求（{1}），可被请求级脚本继续修改；请求可在「请求设置」里勾「不应用集合脚本」跳过。':
      'The {0} scripts apply to every request under it ({1}) and can be further modified per request; a request can skip them by ticking “Ignore collection / folder scripts & commands” in Options. ',
    '这里改过的请求头 / 环境变量会交给请求自己的前置脚本；返回的 request 就是最终要发的请求。':
      'Headers / env values changed here are passed to the request\'s own pre-request script; the returned request is what gets sent. ',
    '请求自己的后置脚本先执行，它的返回值会以 <code>prev</code> 传进来，可以据此汇总/落库/校验。':
      'The request\'s own post-response script runs first and its return value arrives as <code>prev</code> for aggregation / persistence / validation. ',
    '可用 <code>request</code> / <code>response</code> / <code>prev</code> / <code>env</code> / <code>console</code>。':
      'Available globals: <code>request</code> / <code>response</code> / <code>prev</code> / <code>env</code> / <code>console</code>.',
    'Windows 下以 PowerShell 执行，{reqDataFile} 传请求 JSON 临时文件、{resDataFile} 传响应 JSON；stdout 打印 <code>{"request":{...},"query":{...},"env":{...}}</code> 即可改请求与环境变量。':
      'Runs through PowerShell on Windows: {reqDataFile} passes a temp request JSON, {resDataFile} a response JSON; printing <code>{"request":{...},"query":{...},"env":{...}}</code> to stdout changes the request and environment variables.',
    '未定义（{{}} 内的变量在当前环境里找不到）': 'Undefined — this variable does not exist in the current environment',
    /* —— 界面补漏 —— */
    "当前毫秒时间戳": "Current epoch milliseconds",
    "当前秒级时间戳": "Current epoch seconds",
    "ISO 8601 带毫秒时间": "ISO 8601 with milliseconds",
    "今天日期 YYYY-MM-DD": "Today YYYY-MM-DD",
    "当前时间 HH:mm:ss": "Current time HH:mm:ss",
    "日期 + 时间 YYYY-MM-DD HH:mm:ss": "Date + time YYYY-MM-DD HH:mm:ss",
    "当前年份": "Current year",
    "当前月份（两位）": "Current month (2 digits)",
    "当前日（两位）": "Current day (2 digits)",
    "随机 UUID v4": "Random UUID v4",
    "0-100000 随机整数": "Random integer 0-100000",
    "0-100 随机整数": "Random integer 0-100",
    "0-1 随机小数（6 位）": "Random decimal 0-1 (6 digits)",
    "8 位随机字母数字": "8 random alphanumerics",
    "16 位随机十六进制": "16 random hex characters",
    "随机邮箱": "Random email",
    "随机 11 位手机号": "Random 11-digit phone number",
    "随机中文姓名": "Random Chinese name",
    "标签 {0} 有未保存的修改，关闭前要保存吗？": "Tab {0} has unsaved changes. Save before closing?",
    "这 {0} 个标签有未保存的修改：{1}，关闭前要保存吗？": "{0} tabs have unsaved changes: {1}. Save before closing?",
    "全部保存并关闭": "Save all and close",
    "历史快照": "History snapshot",
    "复制到可编辑标签": "Copy to editable tab",
    "重新发送一次": "Send again",
    "参数名": "Parameter name",
    "参数值": "Parameter value",
    "Header 名": "Header name",
    "Header 值": "Header value",
    "这条记录里没有报文头": "No headers in this entry",
    "还没有发送请求": "No request sent yet",
    "旧版本保存的历史记录没有包含报文头，重新发送一次即可看到": "Older history entries have no captured headers — send once again to see them",
    "点击「发送」后即可看到真实的原始请求头": "Send once to capture the real raw request headers",
    "共 {0} 次请求（含重定向跳转）": "{0} requests in total (redirects included)",
    "复制全部": "Copy all",
    "### 第 ": "### Request #",
    " 次请求\n": "\n",
    "文本": "Text",
    "文件": "File",
    "选择文件…": "Choose file…",
    "格式化": "Format",
    "请求体内容…": "Request body…",
    "字段名": "Field name",
    "字段值": "Field value",
    "未选择文件": "No file selected",
    "无认证": "No auth",
    "认证类型": "Auth type",
    "粘贴 token 或 {{token}}": "Paste token or {{token}}",
    "用户名": "Username",
    "密码": "Password",
    "Key 名称": "Key name",
    "Key 值": "Key value",
    "值或 {{变量}}": "Value or {{variable}}",
    "添加到": "Add to",
    "请求头": "Headers",
    "URL 查询参数": "URL query params",
    "已写入环境变量 token": "Wrote token into environment variables",
    "插入示例": "Insert example",
    "清空": "Clear",
    "请求前脚本": "Pre-request scripts",
    "请求后脚本": "Post-response scripts",
    "有": "Yes",
    "无": "No",
    "当前请求": "Current request",
    "未命名": "Untitled",
    "超时 (ms)": "Timeout (ms)",
    "跟随重定向": "Follow redirects",
    "默认（全局：{0}）": "Default (global: {0})",
    "跟随": "Follow",
    "不跟随": "Do not follow",
    "HTTPS 证书校验": "HTTPS certificate verification",
    "校验": "Verify",
    "不校验": "Do not verify",
    "不校验（跳过自签名证书错误）": "Do not verify (skip self-signed certificate errors)",
    "不应用集合 / 文件夹的脚本与命令行（只跑本请求自己的）": "Ignore collection / folder scripts & commands (run only this request’s own)",
    "当前：执行顺序 <b>{0}</b>；集合前置脚本改过的请求头与环境变量会交给本请求脚本继续处理，后置脚本则按相反顺序把返回值用 <code>prev</code> 逐级传回集合脚本（本次共 {1} 段脚本）。": "Current order: <b>{0}</b>; headers and env values changed by collection pre-request scripts are handed to this request’s scripts, while post-response return values travel back through <code>prev</code> ({1} script stages this time).",
    "定时执行（cron）": "Schedule (cron)",
    "5 段：分 时 日 月 周 / 6 段：秒 分 时 日 月 周": "5 fields: min hour day month weekday / 6 fields: sec min hour day month weekday",
    "管理定时任务": "Manage scheduled tasks",
    "解析：<b>{0}</b>": "Parsed: <b>{0}</b>",
    "下次执行：{0}": "Next run: {0}",
    "上次自动执行：{0}": "Last automatic run: {0}",
    "每 {0} 秒": "Every {0} s",
    "每 {0} 分钟": "Every {0} min",
    "每小时第 {0} 分": "Minute {0} of every hour",
    "每天 {0}": "Every day at {0}",
    "工作日 {0}": "Weekdays at {0}",
    "周日": "Sunday",
    "周一": "Monday",
    "周二": "Tuesday",
    "周三": "Wednesday",
    "周四": "Thursday",
    "周五": "Friday",
    "周六": "Saturday",
    "每{0} {1}": "Every {0} {1}",
    "未知错误": "Unknown error",
    "后置脚本": "Post-response scripts",
    "执行器": "Runner",
    "暂无定时任务：在下方选一个请求添加，或在请求设置的「定时执行（cron）」里启用。": "No scheduled tasks yet: pick a request below to add one, or enable “Schedule (cron)” in the request options.",
    "运行中": "Running",
    "已暂停": "Paused",
    "根目录": "Root",
    "下次 {0}": "Next {0}",
    "上次 {0}": "Last {0}",
    "表达式": "Expression",
    "保存": "Save",
    "删除定时任务": "Delete scheduled task",
    "只删掉这条请求的定时配置（表达式与启用状态），请求本身和脚本都保留。继续？": "Only this request’s schedule (expression and enabled state) is removed; the request itself and its scripts stay. Continue?",
    "选择请求…": "Choose a request…",
    "秒 分 时 日 月 周": "sec min hour day month weekday",
    "添加任务": "Add task",
    "执行失败": "Execution failed",
    "知道了": "Got it",
    "复制": "Copy",
    "请求中…": "Sending…",
    "尚未发送请求": "No request sent yet",
    "正在连接 ": "Connecting ",
    "发送失败": "Send failed",
    "↑ 发送": "↑ Sent",
    "↓ 接收": "↓ Received",
    "✖ 错误": "✖ Error",
    "ⓘ 系统": "ⓘ System",
    "· 系统": "· System",
    "WS 已连接": "WS connected",
    "WS 连接中…": "WS connecting…",
    "WS 未连接": "WS disconnected",
    "WebSocket 未连接": "WebSocket not connected",
    "连接成功后，在下方输入框发送消息": "Once connected, type a message below",
    "握手头可在 Headers 里配置，前置脚本同样生效": "Handshake headers can be set in Headers; pre-request scripts also apply",
    "二进制响应（": "Binary response (",
    "（空响应体）": "(empty body)",
    "（二进制内容，已跳过）": "(binary content skipped)",
    "没有发生重定向": "No redirect happened",
    "该类型暂不支持预览。": "Preview is not available for this type.",
    "暂无历史记录": "No history yet",
    "✖ 失败": "✖ Failed",
    "⏰ 定时": "⏰ Scheduled",
    "结果已截断": "Result truncated",
    "结果": "Result",
    "错误：": "Error: ",
    "（二进制内容）": "(binary content)",
    "（未记录结果）": "(no result recorded)",
    "还没有集合，点右上角「＋ 集合」新建。": "No collections yet — click “＋ Collection” in the top-right corner.",
    "{0}脚本会作用于其下所有请求（{1}），可被请求级脚本继续修改；请求可在「请求设置」里勾「不应用集合脚本」跳过。": "{0} scripts apply to every request under it ({1}) and can be modified further per request; a request can skip them by ticking “Ignore collection / folder scripts & commands” in Options. ",
    "确定": "OK",
    "新建集合": "New collection",
    "新集合": "New collection",
    "集合名称": "Collection name",
    "新建文件夹": "New folder",
    "新文件夹": "New folder",
    "文件夹名称": "Folder name",
    "重命名": "Rename",
    "名称": "Name",
    "我的集合": "My collection",
    "请求名称": "Request name",
    "保存到": "Save to",
    "无环境": "No environment",
    "还没有环境，点右上「＋ 环境」新建": "No environments yet — click “＋ Environment” in the top-right corner.",
    "重命名环境": "Rename environment",
    "还没有历史值": "No history values yet",
    "（空）": "(empty)",
    " · 脚本": " · script",
    " · 同步": " · synced",
    "当前环境变量 · ↑↓ 选择 · Enter 插入 · Esc 关闭": "Active environment variables · ↑↓ to choose · Enter to insert · Esc to close",
    "已复制 {{0}}": "Copied {{0}}",
    " · 当前值 {0}": " · current value {0}",
    "脚本": "script",
    "已有同名变量": "Name already exists",
    "将新增": "Will be added",
    "全选": "Select all",
    "取消全选": "Deselect all",
    "变量名": "Variable",
    "要同步的值": "Value to sync",
    "同步到": "Sync to",
    "同步": "Sync",
    "界面语言": "Language",
    "默认超时 (ms)": "Default timeout (ms)",
    "自动跟随 301/302/307/308": "Auto-follow 301/302/307/308",
    "关闭可访问自签名证书的测试环境": "Turn this off to work against self-signed certificates",
    "历史记录上限": "History limit",
    "打开数据目录": "Open data folder",
    "复制代码": "Copy code",
    "文件夹": "Folder",
    "curl 请求": "curl request",
    "方式一：粘贴 curl 命令\n   curl -X POST https://api.example.com/login -H \"Content-Type: application/json\" -d '{\"user\":\"a\"}'\n\n方式二：粘贴 Postman 导出的集合 JSON（Collection v2.1）": "Option 1: paste a curl command\n   curl -X POST https://api.example.com/login -H \"Content-Type: application/json\" -d '{\"user\":\"a\"}'\n\nOption 2: paste a collection JSON exported from Postman (Collection v2.1)",
    "导入": "Import",
    "JSON / 文本": "JSON / text",
    "所有文件": "All files",
    "MoveSee Post 全部集合": "All MoveSee Post collections",
    "清空历史": "Clear history",
    "确定清空全部历史记录吗？": "Clear all history entries?",
    "新建环境": "New environment",
    "新环境": "New environment",
    "环境名称": "Environment name",
    " 个": " ",
    "清空请求": "Clear request",
    "确定清空当前标签的请求内容吗？": "Clear the request content of the current tab?",
    "连接成功": "Connected",
    "GET 查询参数": "GET query params",
    "查询参数示例": "Query params example",
    "本地开发": "Local dev",
    "生产环境": "Production",
    "API 接口文档": "API Reference",
    "接口名称": "API name",
    "响应字段": "Response fields",
    "启用": "Enable",
    "例如：order_{int:1000-9999}_{date}": "e.g. order_{int:1000-9999}_{date}",
    "预览": "Preview",
    "\n…（已截断）": "\n… (truncated)",
    "是": "Yes",
    "否": "No",
    "| Header | 值 |": "| Header | Value |",
    " 等": " etc.",
    "将导出 {0} 个接口": "Exporting {0} APIs",
    "Word 文档（.docx）": "Word document (.docx)",
    "第 {0} 条：": "Entry {0}: ",
    "识别到 {0} 条命令，可解析 {1} 条": "Found {0} commands, {1} parseable",
    "第 ": "No. ",
    " 失败": " failed",
    "中文姓名": "Chinese name",
    "英文姓名": "English name",
    "手机号": "Phone number",
    "邮箱": "Email",
    "身份证号": "ID number",
    "地址": "Address",
    "公司名": "Company name",
    "城市": "City",
    "国家": "Country",
    "银行卡号": "Bank card number",
    "IP 地址": "IP address",
    "日期（YYYY-MM-DD）": "Date (YYYY-MM-DD)",
    "时间（HH:mm:ss）": "Time (HH:mm:ss)",
    "日期时间": "Date & time",
    "时间戳（秒）": "Timestamp (seconds)",
    "整数": "Integer",
    "小数": "Decimal",
    "布尔值": "Boolean",
    "颜色（#hex）": "Color (#hex)",
    "网址": "URL",
    "图片 URL": "Image URL",
    "英文单词": "English word",
    "句子": "Sentence",
    "段落": "Paragraph",
    "MD5 哈希": "MD5 hash",
    "自定义规则": "Custom rule",
    "数据类型": "Data type",
    "语言": "Language",
    "英文": "English",
    "中文": "Chinese",
    "重新生成": "Regenerate",
    "参数：": "Parameters: ",
    "MOCK 自定义": "MOCK custom",
    "查询参数": "Query params",
    "表单参数": "Form params",
    "（未命名）": "(unnamed)",
    "（空值）": "(empty value)",
    "(根)": "(root)",
    "启用后，参数值会在<b>每次发送请求时</b>重新随机生成，不参与固定值发送。<br>": "When enabled, the value is regenerated <b>on every send</b> and is not sent as a fixed value.<br>",
    "自定义规则支持占位符：<code>{name}</code> <code>{nameEn}</code> <code>{phone}</code> <code>{email}</code> <code>{id}</code> ": "Custom rules support placeholders: <code>{name}</code> <code>{nameEn}</code> <code>{phone}</code> <code>{email}</code> <code>{id}</code> ",
    "# API 接口文档": "# API Reference",
    "### 说明": "### Description",
    "### 请求参数": "### Request parameters",
    "### 请求头": "### Request headers",
    "### 请求体示例": "### Request body example",
    "### 请求示例（cURL）": "### Request example (cURL)",
    "### 响应字段": "### Response fields",
    "### 响应示例": "### Response example",
    "| 项目 | 内容 |": "| Item | Content |",
    "| 接口名称 | ": "| API name | ",
    "| 请求方法 | `": "| Method | `",
    "| 请求地址 | `": "| Endpoint | `",
    "| 预期状态 | `": "| Expected status | `",
    "| 参数名 | 类型 | 必填 | 示例值 | 说明 |": "| Parameter | Type | Required | Example | Description |",
    "| 字段名称 | 类型 | 值 |": "| Field | Type | Value |",
    "由 MiniPost": "Exported by MoveSee Post",
    "请求示例（cURL）": "Request example (cURL)",
    "原始请求头": "Raw request headers",
    "保存并关闭": "Save and close",
    "重命名标签": "Rename tab",
    "标签名称": "Tab name",
    "重命名这条历史请求": "Rename this history entry",
    "名称（回车确认）": "Name (press Enter to confirm)",
    " 副本": " copy",
    " 条记录": " entries",
    " 个环境": " environments",
    " · 当前环境": " · active environment",
    " 个变量）": " variables)",
    "选中上方一个环境进行编辑。<br>请求 URL / Params / Headers / Body / 认证 / 脚本里都可以写 <code>{{变量名}}</code> 引用当前环境的变量；": "Select an environment above to edit it.<br>You can write <code>{{variable}}</code> in the request URL / Params / Headers / Body / Auth / Scripts to reference a variable of the active environment; ",
    "变量值本身也能写 <code>{{其他变量}}</code>，会自动递归展开。<br>内置变量：<code>{{$timestamp}}</code>、<code>{{$guid}}</code>、<code>{{$randomInt}}</code>、<code>{{$isoTimestamp}}</code>。": "A value may itself contain <code>{{anotherVariable}}</code> and is expanded recursively.<br>Built-in variables: <code>{{$timestamp}}</code>, <code>{{$guid}}</code>, <code>{{$randomInt}}</code>, <code>{{$isoTimestamp}}</code>.",
    "↻ 刷新": "↻ Refresh",
    "请求头：使用实际发出的原始报文头 ": "Headers: raw headers actually sent ",
    " 个（含自动补齐与脚本修改）": " (auto-added and script-modified included)",
    "请求头：当前请求 ": "Headers: current request ",
    " 个（Headers 分页 + 认证 + Content-Type 推断）· 发送一次后可生成真实报文头": " (Headers tab + auth + inferred Content-Type) · send once to capture the real raw headers",
    " 个响应头（原始格式，未改写）": " response headers (raw, unmodified)",
    "… 还有 ": "… and ",
    " 项未显示": " more not shown",
    "（multipart/form-data，含 ": "(multipart/form-data with ",
    " 个字段）": " fields)",
    "（二进制文件：": "(binary file: ",
    "（二进制响应，": "(binary response, ",
    "），请查看「预览」标签。": "), see the Preview tab.",
    "未知类型": "unknown type",
    " 解码": " decoding",
    "主动断开连接": "Disconnect",
    "连接已关闭（code ": "Connection closed (code ",
    "输入 ": "Enter the ",
    " 或 ": " or ",
    " 地址后点「连接」": " address and click Connect",
    "不是 curl 命令（需以 curl 开头）": "Not a curl command (must start with \"curl\")",
    "参数 ": "Parameter ",
    " 缺少取值": " is missing its value",
    "没解析到 URL，请检查命令是否完整": "No URL parsed — check whether the command is complete",
    "导入的集合": "Imported collections",
    "导入的变量": "Imported variables",
    "无法识别的 JSON（支持 Postman v2.1 集合 / MoveSee Post 导出）": "Unrecognized JSON (supports Postman v2.1 collections / MoveSee Post exports)",
    "内容为空": "is empty",
    "读取剪贴板": "Read from clipboard",
    " 内": " in ",
    "-环境变量.json": "-environment.json",
    " 个变量到 ": " variables into ",
    " 个，更新 ": ", updated ",
    "个接口": " APIs",
    " 条": " entries",
    " 解析失败，已跳过": " failed to parse and was skipped",
    "✖ 脚本执行有错误": "✖ Script error",
    "✓ 脚本已执行": "✓ Script executed",
    "（脚本执行完成，没有返回值）": " (script finished with no return value)",
    "查看详情": "View details",
    "失败：": "Failed: ",
    "继承自集合的脚本：<b>": "Inherited collection scripts: <b>",
    "</b>（前置 ": "</b> (pre ",
    "，后置 ": ", post ",
    " 个脚本/命令（无返回值）": " scripts / commands (no return value)",
    "设置脚本": "Scripts",
    "设置脚本…": "Scripts…",
    "原始 JSON": "Raw JSON",
    "格式化": "Beautify",
    "填入示例": "Fill example",
    "命令行": "Command line",
    "请求前 / 请求后": "pre-request / post-response",
    "这里改过的请求头 / 环境变量会交给下一段脚本；返回的 request 就是最终要发的请求。": "Headers / env values changed here are passed to the next script; the returned request is what gets sent.",
    "请求自己的后置脚本先执行，返回值会以 <code>prev</code> 传进来。": "The request’s own post-response script runs first and its return value arrives as <code>prev</code>.",
    "Windows 下以 PowerShell 执行；请求前用 <code>{reqData}</code> / <code>{reqDataFile}</code> 传请求 JSON，stdout 打印 <code>{\"request\":{…},\"query\":{…},\"env\":{…}}</code> 即可改请求与环境变量。": "Runs through PowerShell on Windows; for pre-request use <code>{reqData}</code> / <code>{reqDataFile}</code> to pass the request JSON, and print <code>{\"request\":{…},\"query\":{…},\"env\":{…}}</code> to stdout to change the request and env vars.",
    "Windows 下以 PowerShell 执行；请求后用 <code>{resData}</code> / <code>{resDataFile}</code> 传响应 JSON，stdout 打印 <code>{\"env\":{…}}</code> 可写回环境变量。": "Runs through PowerShell on Windows; for post-response use <code>{resData}</code> / <code>{resDataFile}</code> to pass the response JSON, and print <code>{\"env\":{…}}</code> to stdout to write env vars back.",
    '示例集合': 'Example collection',
    /* —— 按钮 / 图标提示（title） —— */
    '新建请求标签 (Ctrl+T)': 'New request tab (Ctrl+T)',
    '切换环境': 'Switch environment',
    '界面语言 / Language': 'Interface language',
    '切换主题': 'Switch theme',
    '打开环境变量面板': 'Open the environment panel',
    '导入集合 / 文件': 'Import collection / file',
    '导出集合': 'Export collection',
    '新建集合': 'New collection',
    '把历史请求导出为接口文档': 'Export history as an API document',
    '粘贴 cURL 命令，导出为接口文档': 'Paste cURL commands and export an API document',
    '清空当前请求': 'Clear the current request',
    '按指定编码重新解码响应，解决乱码': 'Re-decode the response with another charset to fix garbled text',
    '按原始字节下载响应（不重复请求）': 'Download the response bytes (no new request)',
    '从 JSON 批量导入变量到当前环境': 'Bulk import variables into this environment from JSON',
    '把当前环境变量批量导出为 JSON': 'Export this environment variables as JSON',
    '点击修改 Mock 规则': 'Click to edit the mock rule',
    'Mock 数据设置': 'Mock data settings',
    '定时任务管理': 'Scheduled task manager',
    '修改定时表达式 · ': 'Edit schedule expression · ',
    '定时任务': 'Scheduled tasks',
    'cURL 文档': 'cURL document',
    '历史快照只读：要改请点上方「复制到可编辑标签」':
      'History snapshot is read-only — use “Copy to editable tab” above to edit',
    '历史快照不可覆盖保存，可用「另存到集合…」':
      'A history snapshot cannot be saved over — use “Save to collection as…” instead',
    '改表达式': 'Edit expression',
    '暂停': 'Pause',
    '启动': 'Start',
    '立即执行': 'Run now',
    '立即执行一次': 'Run once now',
    '打开请求': 'Open request',
    '删除': 'Delete',
    '启用': 'Enable',
    '现在按当前内容执行一次这条请求吗？（不会改动定时配置）':
      'Run this request once right now with its current content? (the schedule stays unchanged)',
    '暂无定时任务': 'No scheduled tasks yet',
    'GET 查询参数': 'GET query params',
    '查询参数示例': 'Query params example',
    '本地开发': 'Local dev',
    '生产环境': 'Production',
    '从 cURL 导出接口文档': 'Export API document from cURL',
    '导出范围': 'Export scope',
    '仅当前这一条请求': 'Only this request',
    '全部历史（按 方法+URL 去重，推荐）': 'All history (dedupe by method + URL, recommended)',
    '全部历史（含重复调用）': 'All history (including repeated calls)',
    '文档格式': 'Document format',
    'Markdown（.md）': 'Markdown (.md)',
    'Word 文档（.docx）': 'Word document (.docx)',
    '包含响应示例': 'Include response examples',
    '生成文档': 'Generate',
    '生成中…': 'Generating…',
    '将导出 {0} 个接口': 'Will export {0} endpoints',
    '（相同 方法+URL 只保留最新一次）': ' (same method + URL keeps only the latest call)',
    ' · 文件名：': ' · file name: ',
    'API 接口文档': 'API Reference',
    'cURL 命令': 'cURL commands',
    '粘贴 cURL 命令后这里会显示识别结果': 'Parsed results appear here once you paste cURL commands',
    '识别到 {0} 条命令，可解析 {1} 条': 'Found {0} command(s), {1} parseable',
    '；失败：': '; failed: ',
    '；': '; ',
    '第 {0} 条：': 'Line {0}: ',
    /* —— 脚本页说明 —— */
    '脚本可用全局对象：': 'Globals available in scripts: ',
    '（当前环境变量名→值）': ' (current environment name → value)',
    '（变量列表）': ' (variable list)',
    '（上一段脚本的返回值）': ' (return value of the previous script)',
    '请求前脚本修改 request 并返回它；请求后脚本可用返回值弹窗展示结果。':
      'The pre-request script modifies request and returns it; the post-response script can return a value that is shown in a dialog.  ',
    '用 ': 'Use ',
    ' 读写环境变量，脚本改过的值会在环境面板标上「脚本」并记入历史。':
      ' to read/write environment variables; values changed by scripts are flagged “script” in the environment panel and recorded in history.  ',
    '执行顺序：集合 → 文件夹 → 本请求（前置），后置反之；集合/文件夹脚本改过的请求头、环境变量会传给本请求脚本，本请求后置脚本的返回值用 ':
      'Order: collection → folder → this request (pre-request), reversed for post-response. Headers and env values changed by collection/folder scripts are passed to this request; the return value of this post-response script is passed on via ',
    ' 传给集合后置脚本。': ' to the collection post-response script.  ',
    '不想继承集合脚本，去「请求设置」勾上「不应用集合 / 文件夹的脚本与命令行」。':
      'To opt out, open “Options” and tick “Ignore collection / folder scripts & commands”.',
    '「': '“',
    '」执行失败': '” failed',
    '」': '”',
    '前置脚本「': 'Pre-request script “',
    '」执行失败：': '” failed: ',
    '」未归入集合，跳过保存': '” is not in a collection — skipped saving',
    '已复制 {{0}}': 'Copied {{0}}',
    ' · 当前值 {0}': ' · current {0}',
    /* —— 系统变量说明 —— */
    '当前毫秒时间戳': 'Current epoch milliseconds',
    '当前秒级时间戳': 'Current epoch seconds',
    'ISO 8601 带毫秒时间': 'ISO 8601 with milliseconds',
    '今天日期 YYYY-MM-DD': 'Today, YYYY-MM-DD',
    '当前时间 HH:mm:ss': 'Current time, HH:mm:ss',
    '日期 + 时间 YYYY-MM-DD HH:mm:ss': 'Date + time, YYYY-MM-DD HH:mm:ss',
    '当前年份': 'Current year',
    '当前月份（两位）': 'Current month (2 digits)',
    '当前日（两位）': 'Current day (2 digits)',
    '随机 UUID v4': 'Random UUID v4',
    '0-100000 随机整数': 'Random integer 0-100000',
    '0-100 随机整数': 'Random integer 0-100',
    '0-1 随机小数（6 位）': 'Random decimal 0-1 (6 places)',
    '8 位随机字母数字': '8 random alphanumerics',
    '16 位随机十六进制': '16 random hex chars',
    '随机邮箱': 'Random email',
    '随机 11 位手机号': 'Random 11-digit phone number',
    '随机中文姓名': 'Random Chinese name',
    '取消': 'Cancel',
    '界面语言': 'Language',
    '简体中文': '简体中文',
    'English': 'English',
    '语言切换后界面即时生效。': 'Switching language applies immediately.',
    // 定时任务
    '定时执行（cron）': 'Schedule (cron)',
    '管理定时任务': 'Manage scheduled tasks',
    '分 时 日 月 周，例如 */5 * * * *': 'sec min hour day month weekday, e.g. */5 * * * * *',
    '表达式': 'Expression',
    '状态': 'Status',
    '运行中': 'Running',
    '已暂停': 'Paused',
    '上次执行': 'Last run',
    '从未执行': 'Never',
    '添加任务': 'Add task',
    '选择请求…': 'Pick a request…',
    '全部定时任务集中在这里管理：启用、暂停、删除，或把任意集合请求加入定时。':
      'Manage every scheduled task here: start, pause, delete, or add any collection request.',
    '任务已添加': 'Task added',
    '任务已删除': 'Task removed',
    '已启用定时': 'Schedule enabled',
    '已暂停定时': 'Schedule paused',
    '打开该请求': 'Open request',
    '下次执行': 'Next run',
    '关闭': 'Close',
    // 上下文菜单
    '打开': 'Open',
    '重命名': 'Rename',
    '重命名…': 'Rename…',
    '重命名为…': 'Rename to…',
    '打开（只读快照）': 'Open (read-only snapshot)',
    '打开并编辑': 'Open & edit',
    '复制 URL': 'Copy URL',
    '复制请求': 'Duplicate request',
    '复制到新标签': 'Copy to new tab',
    '删除集合': 'Delete collection',
    '删除环境': 'Delete environment',
    '删除这条记录': 'Delete this record',
    '查看结果详情': 'View result details',
    '立即发送一次': 'Send once now',
    '另存到集合…': 'Save to collection…',
    '导出为接口文档…': 'Export as API doc…',
    '设为当前环境': 'Set as active',
    '新建文件夹': 'New folder',
    '新建请求': 'New request',
    '编辑请求前脚本': 'Edit pre-request script',
    '编辑请求后脚本': 'Edit post-response script',
    '关闭其他': 'Close others',
    '关闭右侧': 'Close to the right',
    '关闭左侧': 'Close to the left',
    '重新发送一次': 'Resend',
    '复制到可编辑标签': 'Copy to editable tab',
    '导出为 Postman': 'Export as Postman',
    // 默认名称 / 弹窗
    '未命名请求': 'Untitled request',
    '新集合': 'New collection',
    '集合名称': 'Collection name',
    '新文件夹': 'New folder',
    '文件夹名称': 'Folder name',
    '名称': 'Name',
    '确定': 'OK',
    '插入示例': 'Insert example',
    '在此编写 JavaScript，可修改 request / 读取 response':
      'Write JavaScript here; you can modify request / read response',
    '尚未执行过。调度器每秒检查一次，结果会写入历史。':
      'Not run yet. The scheduler checks every second while the app is running; results go to history.',
    '禁用': 'Disable',
    '代码': 'Code',
    // V15 补充：界面残留文案
    '参数名': 'Key',
    '参数值': 'Value',
    '自动': 'Auto',
    '发送中': 'Sending',
    '断开': 'Disconnect',
    '连接': 'Connect',
    '格式化': 'Format',
    '历史快照': 'History snapshot',
    '记录已删除': 'record deleted',
    '只读，不可修改；要改请复制成可编辑标签':
      'read-only; copy it to an editable tab to make changes',
    '请求体内容…': 'Request body…',
    '该请求不携带请求体。': 'This request has no body.',
    '字段名': 'Field name',
    '字段值': 'Field value',
    '请求中…': 'Sending…',
    '暂无历史记录': 'No history yet',
    '⏰ 定时': '⏰ Scheduled',
    '单击查看这条历史快照（只读）· 双击重命名 · 右键更多操作':
      'Click to view this snapshot (read-only) · double-click to rename · right-click for more',
    '结果已截断': 'truncated',
    '请求头不区分大小写。留空 Content-Type 时会根据 Body 类型自动补全。':
      'Header names are case-insensitive. An empty Content-Type is filled in from the Body type.',
    '认证信息会在发送时自动注入请求头或 URL。':
      'Auth details are injected into the headers or URL when sending.',
    '语言切换后界面即时生效；数据保存在本机，路径可用下方按钮查看。':
      'Language applies immediately; data is stored locally — the button below opens the folder.',
    '支持：curl 命令、Postman 集合（v2.1）、MoveSee Post 导出文件；也可以把文件直接拖进窗口。':
      'Supports: curl commands, Postman collections (v2.1), MoveSee Post exports; you can also drag a file into the window.',
    '5 段 <code>分 时 日 月 周</code>，6 段 <code>秒 分 时 日 月 周</code>（秒级）。示例：<code>*/10 * * * * *</code> 每 10 秒、<code>0 */5 * * * *</code> 每 5 分钟、<code>0 0 9 * * 1-5</code> 工作日 9:00。':
      '5 fields <code>min hour day month weekday</code>, 6 fields <code>sec min hour day month weekday</code> (second-level). Examples: <code>*/10 * * * * *</code> every 10s, <code>0 */5 * * * *</code> every 5min, <code>0 0 9 * * 1-5</code> weekdays 9:00.',
    '后台每秒扫描一次定时任务；支持 5 段 <code>分 时 日 月 周</code> 与 6 段 <code>秒 分 时 日 月 周</code>（秒级）。执行结果会写入历史并标记 ⏰。':
      'Tasks are checked every second; 5 fields <code>min hour day month weekday</code> or 6 fields <code>sec min hour day month weekday</code>. Results are written to history and tagged ⏰.',
    '请求 URL，例如 https://httpbin.org/get': 'Request URL, e.g. https://httpbin.org/get',
    '查询参数会自动拼接到 URL 上，支持 <code>{{变量}}</code>。':
      'Query params are appended to the URL automatically; <code>{{variable}}</code> is supported.',
    '值可引用其他变量，如 <code>{{baseUrl}}</code>；脚本里用 <code>pm.environment.set("k","v")</code> 也能改这里的值':
      'Values may reference other variables, e.g. <code>{{baseUrl}}</code>; scripts can also set them via <code>pm.environment.set("k","v")</code>',
    '请求名称': 'Request name',
    '响应字段': 'Response fields',
    '层级': 'Level',
    '类型': 'Type',
    '值': 'Value',
    '必填': 'Required',
    '示例值': 'Example',
    '说明': 'Description',
    '接口名称': 'API name',
    '请求地址': 'Endpoint',
    '请求方法': 'Method',
    '请求参数': 'Request parameters',
    '请求示例': 'Request example',
    '响应示例': 'Response example'
  };

  /* ---------------- 日本語 / Français / Deutsch：核心词汇 ----------------
     未收录的条目自动回退英文，再回退中文源串，保证任何语言下都不会只剩中文。 */
  const TRI = [
    ['确定', 'OK', 'OK', 'OK'],
    ['取消', 'キャンセル', 'Annuler', 'Abbrechen'],
    ['保存', '保存', 'Enregistrer', 'Speichern'],
    ['保存并关闭', '保存して閉じる', 'Enregistrer et fermer', 'Speichern und schließen'],
    ['全部保存', 'すべて保存', 'Tout enregistrer', 'Alle speichern'],
    ['关闭', '閉じる', 'Fermer', 'Schließen'],
    ['删除', '削除', 'Supprimer', 'Löschen'],
    ['重命名', '名前を変更', 'Renommer', 'Umbenennen'],
    ['复制', 'コピー', 'Copier', 'Kopieren'],
    ['清空', 'クリア', 'Effacer', 'Leeren'],
    ['导入', 'インポート', 'Importer', 'Importieren'],
    ['导出', 'エクスポート', 'Exporter', 'Exportieren'],
    ['发送', '送信', 'Envoyer', 'Senden'],
    ['发送中', '送信中', 'Envoi…', 'Senden…'],
    ['连接', '接続', 'Connecter', 'Verbinden'],
    ['断开', '切断', 'Déconnecter', 'Trennen'],
    ['设置', '設定', 'Paramètres', 'Einstellungen'],
    ['环境变量', '環境変数', 'Variables d’environnement', 'Umgebungsvariablen'],
    ['集合', 'コレクション', 'Collections', 'Sammlungen'],
    ['历史', '履歴', 'Historique', 'Verlauf'],
    ['请求', 'リクエスト', 'Requête', 'Anfrage'],
    ['响应', 'レスポンス', 'Réponse', 'Antwort'],
    ['参数', 'パラメータ', 'Paramètres', 'Parameter'],
    ['请求头', 'ヘッダー', 'En-têtes', 'Header'],
    ['请求体', 'ボディ', 'Corps', 'Body'],
    ['认证', '認証', 'Authentification', 'Authentifizierung'],
    ['脚本', 'スクリプト', 'Scripts', 'Skripte'],
    ['设置项', 'オプション', 'Options', 'Optionen'],
    ['原始请求头', '送信ヘッダー', 'En-têtes envoyés', 'Gesendete Header'],
    ['新建请求', '新規リクエスト', 'Nouvelle requête', 'Neue Anfrage'],
    ['未命名请求', '無題のリクエスト', 'Requête sans titre', 'Unbenannte Anfrage'],
    ['新建集合', '新規コレクション', 'Nouvelle collection', 'Neue Sammlung'],
    ['新建环境', '新規環境', 'Nouvel environnement', 'Neue Umgebung'],
    ['新建文件夹', '新規フォルダ', 'Nouveau dossier', 'Neuer Ordner'],
    ['当前环境', '現在の環境', 'Environnement actif', 'Aktive Umgebung'],
    ['变量名', '変数名', 'Nom de variable', 'Variablenname'],
    ['变量值', '値', 'Valeur', 'Wert'],
    ['添加变量', '変数を追加', 'Ajouter une variable', 'Variable hinzufügen'],
    ['系统变量（内置）', 'システム変数（組み込み）', 'Variables système (intégrées)', 'Systemvariablen (integriert)'],
    ['超时 (ms)', 'タイムアウト (ms)', 'Délai (ms)', 'Timeout (ms)'],
    ['跟随重定向', 'リダイレクトを追う', 'Suivre les redirections', 'Weiterleitungen folgen'],
    ['校验 HTTPS 证书', 'HTTPS 証明書を検証', 'Vérifier le certificat HTTPS', 'HTTPS-Zertifikat prüfen'],
    ['历史记录上限', '履歴の上限', 'Limite d’historique', 'Verlaufslimit'],
    ['界面语言', '表示言語', 'Langue de l’interface', 'Sprache'],
    ['主题', 'テーマ', 'Thème', 'Design'],
    ['默认超时', '既定のタイムアウト', 'Délai par défaut', 'Standard-Timeout'],
    ['打开数据目录', 'データフォルダーを開く', 'Ouvrir le dossier de données', 'Datenordner öffnen'],
    ['定时执行 (cron)', 'スケジュール (cron)', 'Planification (cron)', 'Zeitplan (cron)'],
    ['启用', '有効', 'Activer', 'Aktivieren'],
    ['立即执行', '今すぐ実行', 'Exécuter maintenant', 'Jetzt ausführen'],
    ['立即执行一次', '一度だけ実行', 'Exécuter une fois', 'Einmal ausführen'],
    ['暂停', '一時停止', 'Suspendre', 'Pausieren'],
    ['启动', '開始', 'Démarrer', 'Starten'],
    ['定时任务', 'スケジュール', 'Tâches planifiées', 'Geplante Aufgaben'],
    ['定时任务管理', 'スケジュール管理', 'Gestion des tâches', 'Zeitplanverwaltung'],
    ['添加任务', 'タスクを追加', 'Ajouter une tâche', 'Aufgabe hinzufügen'],
    ['改表达式', '式を変更', 'Modifier l’expression', 'Ausdruck ändern'],
    ['打开请求', 'リクエストを開く', 'Ouvrir la requête', 'Anfrage öffnen'],
    ['暂无定时任务', 'スケジュールはまだありません', 'Aucune tâche planifiée', 'Keine Zeitpläne'],
    ['解析：', '解析：', 'Analyse : ', 'Auswertung: '],
    ['下次执行：{0}', '次回：{0}', 'Prochaine : {0}', 'Nächste: {0}'],
    ['上次自动执行：{0}', '前回の自動実行：{0}', 'Dernière exécution auto : {0}', 'Letzte Auto-Ausführung: {0}'],
    ['每 {0} 秒', '{0} 秒ごと', 'Toutes les {0} s', 'Alle {0} s'],
    ['每 {0} 分钟', '{0} 分ごと', 'Toutes les {0} min', 'Alle {0} min'],
    ['每小时第 {0} 分', '毎時 {0} 分', 'Chaque heure à la minute {0}', 'Stündlich bei Minute {0}'],
    ['每天 {0}', '毎日 {0}', 'Chaque jour à {0}', 'Täglich um {0}'],
    ['请求前脚本', 'リクエスト前スクリプト', 'Script avant requête', 'Skript vor Anfrage'],
    ['请求后脚本', 'レスポンス後スクリプト', 'Script après réponse', 'Skript nach Antwort'],
    ['请求前命令行', 'リクエスト前コマンド', 'Commande avant requête', 'Befehl vor Anfrage'],
    ['请求后命令行', 'レスポンス後コマンド', 'Commande après réponse', 'Befehl nach Antwort'],
    ['插入示例', '例を挿入', 'Insérer un exemple', 'Beispiel einfügen'],
    ['脚本执行结果', 'スクリプト結果', 'Résultat du script', 'Skriptergebnis'],
    ['执行失败：', '実行に失敗：', 'Échec : ', 'Fehlgeschlagen: '],
    ['执行完成：', '実行完了：', 'Terminé : ', 'Fertig: '],
    ['已复制', 'コピーしました', 'Copié', 'Kopiert'],
    ['复制失败', 'コピーに失敗', 'Échec de la copie', 'Kopieren fehlgeschlagen'],
    ['已保存', '保存しました', 'Enregistré', 'Gespeichert'],
    ['设置已保存', '設定を保存しました', 'Paramètres enregistrés', 'Einstellungen gespeichert'],
    ['未知错误', '不明なエラー', 'Erreur inconnue', 'Unbekannter Fehler'],
    ['请求失败', 'リクエスト失敗', 'Requête échouée', 'Anfrage fehlgeschlagen'],
    ['导出 API 说明文档', 'API ドキュメントを書き出す', 'Exporter la documentation API', 'API-Dokument exportieren'],
    ['从 cURL 导出接口文档', 'cURL から API ドキュメントを作成', 'Documentation API depuis cURL', 'API-Dokument aus cURL'],
    ['导出范围', '範囲', 'Portée', 'Umfang'],
    ['文档格式', '形式', 'Format', 'Format'],
    ['文档标题', 'タイトル', 'Titre', 'Titel'],
    ['包含响应示例', 'レスポンス例を含める', 'Inclure des exemples de réponse', 'Antwortbeispiele einbeziehen'],
    ['生成文档', '生成', 'Générer', 'Erzeugen'],
    ['生成中…', '生成中…', 'Génération…', 'Wird erzeugt…'],
    ['全部历史（按 方法+URL 去重，推荐）', '全履歴（メソッド+URL で重複排除・推奨）', 'Tout l’historique (dédupliqué, recommandé)', 'Gesamter Verlauf (dedupliziert, empfohlen)'],
    ['Markdown（.md）', 'Markdown（.md）', 'Markdown (.md)', 'Markdown (.md)'],
    ['Word 文档（.docx）', 'Word 文書（.docx）', 'Document Word (.docx)', 'Word-Dokument (.docx)'],
    ['响应已复制', 'レスポンスをコピーしました', 'Réponse copiée', 'Antwort kopiert'],
    ['保存到文件', 'ファイルに保存', 'Enregistrer dans un fichier', 'In Datei speichern'],
    ['下载', 'ダウンロード', 'Télécharger', 'Herunterladen'],
    ['美化', '整形', 'Embellir', 'Formatieren'],
    ['原始', '生', 'Brut', 'Roh'],
    ['预览', 'プレビュー', 'Aperçu', 'Vorschau'],
    ['响应头', 'レスポンスヘッダー', 'En-têtes de réponse', 'Antwort-Header'],
    ['重定向', 'リダイレクト', 'Redirections', 'Weiterleitungen'],
    ['尚未收到响应，先发一个请求吧', '応答はまだありません。まずリクエストを送信してください', 'Aucune réponse : envoyez une requête', 'Noch keine Antwort – Anfrage senden'],
    ['发送失败', '送信に失敗', 'Échec de l’envoi', 'Senden fehlgeschlagen'],
    ['历史记录为空，先发几个请求吧', '履歴は空です。まずリクエストを送信してください', 'Historique vide : envoyez une requête', 'Verlauf leer – Anfrage senden'],
    ['不应用集合 / 文件夹的脚本与命令行', 'コレクション / フォルダーのスクリプトとコマンドを使わない', 'Ignorer les scripts et commandes de la collection / du dossier', 'Skripte und Befehle der Sammlung / des Ordners ignorieren'],
    ['表达式不合法', '式が不正です', 'Expression invalide', 'Ungültiger Ausdruck'],
    ['启用后应用运行期间每秒检查一次', '有効にするとアプリ実行中は毎秒チェックします', 'Une fois activé, vérification chaque seconde', 'Nach Aktivierung jede Sekunde geprüft'],
  ];
  const buildLang = (idx) => Object.fromEntries(TRI.map((r) => [r[0], r[idx]]));
  const JA = buildLang(1);
  const FR = buildLang(2);
  const DE = buildLang(3);

  const DICTS = { en: EN, ja: JA, fr: FR, de: DE };
  const LANGS = [
    ['en', 'English'],
    ['zh', '简体中文'],
    ['ja', '日本語'],
    ['fr', 'Français'],
    ['de', 'Deutsch']
  ];
  window.LANGUAGES = LANGS;

  function normalizeLang(v) {
    const s = String(v || '').toLowerCase();
    return LANGS.some((l) => l[0] === s) ? s : 'en';
  }
  window.normalizeLang = normalizeLang;

  let lang = 'en';
  const listeners = [];

  function lookup(l, key) {
    const d = DICTS[l];
    return d && Object.prototype.hasOwnProperty.call(d, key) ? d[key] : null;
  }

  function T(zh) {
    if (lang === 'zh') return zh;
    const hit = lookup(lang, zh);
    if (hit != null) return hit;
    const en = lookup('en', zh); // 未翻译的条目回退英文，绝不回退成中文
    return en != null ? en : zh;
  }
  window.T = T;

  /* 带占位符的翻译：TF('下次执行：{0}', '12:30') */
  function TF(zh) {
    const args = Array.prototype.slice.call(arguments, 1);
    let s = T(zh);
    args.forEach((v, i) => {
      s = s.split('{' + i + '}').join(v == null ? '' : String(v));
    });
    return s;
  }
  window.TF = TF;

  function getLang() {
    return lang;
  }
  window.getLang = getLang;

  // 深度兜底：把没标 data-i18n 的静态文案（text / placeholder / title / option）
  // 按字典整串匹配翻译；原文保存在 WeakMap 里，切回中文能还原。
  // 不碰用户数据区（响应体、代码块、输入框里的值）。
  const TEXT_SRC = new WeakMap();
  const ATTR_SRC = new WeakMap();
  const SKIP_SEL = 'pre, code, textarea, input, .resp-body, .script-editor, .cm-editor';

  function skipNode(node) {
    let p = node.parentElement;
    while (p) {
      if (p.matches && p.matches(SKIP_SEL)) return true;
      if (p.isContentEditable) return true;
      p = p.parentElement;
    }
    return false;
  }

  function deepTranslate(scope) {
    const root = scope || document.body;
    if (!root) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((n) => {
      const raw = n.textContent;
      const key = raw.trim();
      if (!key) return;
      if (lang !== 'zh') {
        const tr = T(key);
        if (tr === key) return;
        if (skipNode(n)) return;
        if (!TEXT_SRC.has(n)) TEXT_SRC.set(n, raw);
        n.textContent = raw.replace(key, tr);
      } else if (TEXT_SRC.has(n)) {
        n.textContent = TEXT_SRC.get(n);
        TEXT_SRC.delete(n);
      }
    });

    const els = root.querySelectorAll('[placeholder],[title],option');
    els.forEach((elx) => {
      // 输入框的 placeholder / title 要翻；只有响应体里的代码块整体不动
      if (elx.closest && elx.closest('.resp-body pre, .resp-body code')) return;
      ['placeholder', 'title'].forEach((attr) => {
        const v = elx.getAttribute(attr);
        if (!v) return;
        const key = v.trim();
        let store = ATTR_SRC.get(elx);
        if (lang !== 'zh') {
          const tr = T(key);
          if (tr === key) return;
          if (!store) {
            store = {};
            ATTR_SRC.set(elx, store);
          }
          if (!store[attr]) store[attr] = v;
          elx.setAttribute(attr, tr);
        } else if (store && store[attr]) {
          elx.setAttribute(attr, store[attr]);
          delete store[attr];
        }
      });
      if (elx.tagName === 'OPTION') {
        const key = (elx.textContent || '').trim();
        const tr = lang === 'zh' ? key : T(key);
        if (lang !== 'zh' && tr !== key && !elx.__i18nZh) {
          elx.__i18nZh = elx.textContent;
          elx.textContent = tr;
        } else if (lang === 'zh' && elx.__i18nZh) {
          elx.textContent = elx.__i18nZh;
          delete elx.__i18nZh;
        }
      }
    });
  }
  window.applyI18nDeep = deepTranslate;

  function applyI18nDom(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach((n) => {
      const key = n.getAttribute('data-i18n');
      const txt = T(key);
      if (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA') return;
      if (n.children.length === 0) {
        n.textContent = txt;
        return;
      }
      // 带子元素（例如 Params 后面的计数 <i>）时，只替换开头的文本节点，保留子元素
      const first = Array.from(n.childNodes).find((c) => c.nodeType === 3 && c.textContent.trim());
      if (first) first.textContent = txt + ' ';
      else if (n.hasAttribute('data-i18n-strict')) n.textContent = txt;
    });
    scope.querySelectorAll('[data-i18n-ph]').forEach((n) => {
      n.setAttribute('placeholder', T(n.getAttribute('data-i18n-ph')));
    });
    scope.querySelectorAll('[data-i18n-title]').forEach((n) => {
      n.setAttribute('title', T(n.getAttribute('data-i18n-title')));
    });
    // 顶部主题下拉
    const themeSel = document.querySelector('#themeSelect');
    if (themeSel) {
      const map = { dark: ['黑色主题', 'Dark', 'ダーク', 'Sombre', 'Dunkel'], light: ['白色主题', 'Light', 'ライト', 'Clair', 'Hell'], gold: ['金色主题', 'Gold', 'ゴールド', 'Or', 'Gold'] };
      const idx = { en: 1, zh: 0, ja: 2, fr: 3, de: 4 }[lang] || 1;
      Array.from(themeSel.options).forEach((o) => {
        const m = map[o.value];
        if (m) o.textContent = m[idx];
      });
    }
    const langSel = document.querySelector('#langSelect');
    if (langSel) {
      langSel.textContent = '';
      LANGS.forEach(([v, label]) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = label;
        langSel.appendChild(o);
      });
      langSel.value = lang;
    }
    deepTranslate(document.body);
  }
  window.applyI18nDom = applyI18nDom;

  function setLang(next, silent) {
    lang = normalizeLang(next);
    document.documentElement.setAttribute('lang', lang === 'zh' ? 'zh-CN' : lang);
    applyI18nDom(document);
    listeners.forEach((fn) => {
      try {
        fn(lang);
      } catch (e) {}
    });
    return { lang, silent: !!silent };
  }
  window.setLang = setLang;

  window.onLangChange = function (fn) {
    listeners.push(fn);
  };
})();
