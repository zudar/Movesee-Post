/**
 * MoveSee Post WebSocket 演示服务
 * ------------------------------------------------------------
 * 启动：node ws-demo-server.js        （或双击 启动WS服务.bat）
 * 默认端口 8790，可改：node ws-demo-server.js 8791
 *
 * 提供的端点：
 *   GET  /                    浏览器打开，看端点说明
 *   GET  /health              健康检查 JSON
 *   WS   /ws                  通用回显：文本回 JSON，二进制原样回；支持指令 ping / time / echo / broadcast / close
 *   WS   /chat?name=小明      房间广播：进房、退房、消息都会广播给同一房间的所有连接
 *   WS   /tick?interval=2000  定时推送：每隔 interval 毫秒推一条 {"type":"tick",...}
 *   WS   /binary              二进制演示：连上先推一个二进制帧，之后二进制回显
 *   WS   /secure?token=demo-token   鉴权演示：token 不对直接断（code 4001）
 *
 * 实现要点：所有端点共用一个 http server，用 noServer + 手动 upgrade 分发，
 * 避免多个 WebSocketServer 同时挂同一个 server 时互相抢握手。
 *
 * 依赖：ws（本项目 node_modules 里已有）
 */
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = Number(process.argv[2] || process.env.WS_PORT || 8790);
const startedAt = Date.now();
let clientSeq = 0;
const rooms = new Map(); // 房间名 -> Set<ws>

const log = (...args) => {
  const t = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  console.log('[' + t + ']', ...args);
};

const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" />
<title>MoveSee Post WebSocket 演示服务</title>
<style>
  body{font-family:-apple-system,"Microsoft YaHei",sans-serif;max-width:780px;margin:40px auto;padding:0 20px;color:#1f2328;line-height:1.7}
  h1{font-size:22px}code{background:#f3f4f6;padding:2px 6px;border-radius:4px;font-family:Consolas,monospace}
  table{border-collapse:collapse;width:100%;margin-top:12px}td,th{border:1px solid #e5e7eb;padding:8px 10px;text-align:left;font-size:14px}
  th{background:#f9fafb}small{color:#6b7280}
</style></head><body>
<h1>MoveSee Post WebSocket 演示服务</h1>
<p>服务运行在 <code>ws://127.0.0.1:${PORT}</code>。把 <code>examples/WebSocket示例.json</code> 导入 MoveSee Post 后可以直接连接。</p>
<table>
  <tr><th>端点</th><th>说明</th></tr>
  <tr><td><code>ws://127.0.0.1:${PORT}/ws</code></td><td>通用回显，支持 <code>{"action":"ping"}</code> / <code>time</code> / <code>echo</code> / <code>broadcast</code></td></tr>
  <tr><td><code>ws://127.0.0.1:${PORT}/chat?name=小明</code></td><td>房间广播，多个客户端互看消息</td></tr>
  <tr><td><code>ws://127.0.0.1:${PORT}/tick?interval=2000</code></td><td>定时推送（毫秒）</td></tr>
  <tr><td><code>ws://127.0.0.1:${PORT}/binary</code></td><td>二进制帧演示</td></tr>
  <tr><td><code>ws://127.0.0.1:${PORT}/secure?token=demo-token</code></td><td>鉴权演示，token 错则断开（4001）</td></tr>
</table>
<p><small>进程 PID ${process.pid} · 启动于 ${new Date(startedAt).toLocaleString('zh-CN')}</small></p>
</body></html>`;

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, uptimeMs: Date.now() - startedAt, clients: clientSeq, rooms: [...rooms.keys()] }));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
});

/* ---------------- 通用工具 ---------------- */
const roomOf = (name) => {
  if (!rooms.has(name)) rooms.set(name, new Set());
  return rooms.get(name);
};
const addClient = (name, ws) => roomOf(name).add(ws);
const delClient = (name, ws) => {
  const set = rooms.get(name);
  if (set) {
    set.delete(ws);
    if (!set.size) rooms.delete(name);
  }
};
const broadcast = (name, payload, except) => {
  const set = rooms.get(name);
  if (!set) return 0;
  const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
  let n = 0;
  set.forEach((c) => {
    if (c === except) return;
    if (c.readyState === c.OPEN) {
      try {
        c.send(data);
        n++;
      } catch (e) {}
    }
  });
  return n;
};
const sendJson = (ws, obj) => {
  if (ws.readyState === ws.OPEN) {
    try {
      ws.send(JSON.stringify(obj));
    } catch (e) {}
  }
};

/* ---------------- WS /ws 通用回显 ---------------- */
function onEcho(ws, req) {
  ws.__cid = 'c' + ++clientSeq;
  addClient('/ws', ws);
  log('[/ws] 连接', ws.__cid, 'UA=', req.headers['user-agent'] || '-');
  sendJson(ws, {
    type: 'welcome',
    clientId: ws.__cid,
    path: '/ws',
    tip: '发送 {"action":"ping"} 试试，或直接发任意文本（会回显）',
    ts: Date.now()
  });

  ws.on('message', (data, isBinary) => {
    if (isBinary) {
      log('[/ws] 收到二进制', data.length, '字节');
      try {
        ws.send(data);
      } catch (e) {}
      return;
    }
    const text = data.toString();
    log('[/ws] 收到', ws.__cid, text.slice(0, 120));
    let msg = null;
    try {
      msg = JSON.parse(text);
    } catch (e) {}

    if (msg && typeof msg === 'object' && msg.action) {
      const action = String(msg.action);
      if (action === 'ping') return sendJson(ws, { type: 'pong', ts: Date.now() });
      if (action === 'time') return sendJson(ws, { type: 'time', iso: new Date().toISOString(), ts: Date.now() });
      if (action === 'echo') return sendJson(ws, { type: 'echo', data: msg.data === undefined ? null : msg.data, ts: Date.now() });
      if (action === 'broadcast') {
        const n = broadcast('/ws', { type: 'broadcast', from: ws.__cid, data: msg.data === undefined ? null : msg.data, ts: Date.now() }, ws);
        return sendJson(ws, { type: 'broadcast-sent', to: n, ts: Date.now() });
      }
      if (action === 'close') {
        sendJson(ws, { type: 'bye', ts: Date.now() });
        return ws.close(1000, 'client asked');
      }
      return sendJson(ws, { type: 'error', message: '未知 action：' + action, ts: Date.now() });
    }

    sendJson(ws, { type: 'echo', received: text, len: text.length, ts: Date.now() });
  });

  ws.on('pong', () => log('[/ws] pong', ws.__cid));
  ws.on('close', (code) => {
    delClient('/ws', ws);
    log('[/ws] 断开', ws.__cid, 'code=', code);
  });
  ws.on('error', (e) => log('[/ws] 错误', ws.__cid, e && e.message));
}

/* ---------------- WS /chat 房间广播 ---------------- */
function onChat(ws, req) {
  ws.__cid = 'u' + ++clientSeq;
  const u = new URL('http://x' + req.url);
  ws.__name = u.searchParams.get('name') || ws.__cid;
  addClient('/chat', ws);
  const online = roomOf('/chat').size;
  log('[/chat] 进房', ws.__name, '在线', online);
  sendJson(ws, { type: 'welcome', clientId: ws.__cid, name: ws.__name, online, ts: Date.now() });
  broadcast('/chat', { type: 'join', name: ws.__name, online, ts: Date.now() }, ws);

  ws.on('message', (data) => {
    const text = data.toString();
    log('[/chat]', ws.__name, text.slice(0, 120));
    broadcast('/chat', { type: 'message', from: ws.__name, text, ts: Date.now() });
  });
  ws.on('close', () => {
    delClient('/chat', ws);
    const left = roomOf('/chat').size;
    broadcast('/chat', { type: 'leave', name: ws.__name, online: left, ts: Date.now() });
    log('[/chat] 退房', ws.__name, '在线', left);
  });
  ws.on('error', () => {});
}

/* ---------------- WS /tick 定时推送 ---------------- */
function onTick(ws, req) {
  ws.__cid = 't' + ++clientSeq;
  const u = new URL('http://x' + req.url);
  let interval = Number(u.searchParams.get('interval')) || 2000;
  interval = Math.max(200, Math.min(interval, 60000));
  let seq = 0;
  log('[/tick] 连接', ws.__cid, '间隔', interval, 'ms');
  sendJson(ws, { type: 'welcome', clientId: ws.__cid, interval, ts: Date.now() });
  const timer = setInterval(() => {
    seq++;
    sendJson(ws, { type: 'tick', seq, iso: new Date().toISOString(), ts: Date.now() });
  }, interval);
  ws.on('message', (data) => log('[/tick] 收到', ws.__cid, data.toString().slice(0, 80)));
  ws.on('close', () => {
    clearInterval(timer);
    log('[/tick] 断开', ws.__cid, '共推送', seq, '条');
  });
  ws.on('error', () => clearInterval(timer));
}

/* ---------------- WS /binary 二进制 ---------------- */
function onBinary(ws) {
  ws.__cid = 'b' + ++clientSeq;
  addClient('/binary', ws);
  log('[/binary] 连接', ws.__cid);
  ws.send(Buffer.from('MoveSee Post 二进制示例 ✔'), { binary: true });
  sendJson(ws, { type: 'welcome', clientId: ws.__cid, note: '已发送一个二进制帧；再发二进制会加前缀 echo: 回显', ts: Date.now() });
  ws.on('message', (data, isBinary) => {
    if (isBinary) {
      ws.send(Buffer.concat([Buffer.from('echo:'), Buffer.from(data)]), { binary: true });
    } else {
      sendJson(ws, { type: 'text-echo', received: data.toString(), ts: Date.now() });
    }
  });
  ws.on('close', () => delClient('/binary', ws));
  ws.on('error', () => {});
}

/* ---------------- WS /secure 鉴权 ---------------- */
function onSecure(ws, req) {
  const u = new URL('http://x' + req.url);
  const token = u.searchParams.get('token') || '';
  const auth = String(req.headers.authorization || '');
  const ok = token === 'demo-token' || auth === 'Bearer demo-token';
  if (!ok) {
    log('[/secure] 拒绝：token=', token || '(空)', 'auth=', auth || '(空)');
    try {
      ws.close(4001, 'unauthorized: 需要 ?token=demo-token');
    } catch (e) {}
    return;
  }
  ws.__cid = 's' + ++clientSeq;
  addClient('/secure', ws);
  log('[/secure] 鉴权通过', ws.__cid);
  sendJson(ws, { type: 'welcome', clientId: ws.__cid, note: '鉴权通过，之后的文本消息会回显', ts: Date.now() });
  ws.on('message', (data) => {
    const text = data.toString();
    sendJson(ws, { type: 'echo', received: text, ts: Date.now() });
  });
  ws.on('close', () => delClient('/secure', ws));
  ws.on('error', () => {});
}

/* ---------------- 路由分发（单实例，按 path 分流） ---------------- */
const routes = {
  '/ws': onEcho,
  '/chat': onChat,
  '/tick': onTick,
  '/binary': onBinary,
  '/secure': onSecure
};

const wss = new WebSocketServer({ noServer: true, clientTracking: false });

server.on('upgrade', (req, socket, head) => {
  let pathname = '/';
  try {
    pathname = new URL('http://x' + req.url).pathname;
  } catch (e) {}
  const handler = routes[pathname];
  if (!handler) {
    socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    try {
      handler(ws, req);
    } catch (e) {
      log('处理连接出错', pathname, e && e.message);
      try {
        ws.close(1011, 'server error');
      } catch (e2) {}
    }
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('');
  console.log('  MoveSee Post WebSocket 演示服务已启动');
  console.log('  ------------------------------------------------');
  console.log('  说明页    http://127.0.0.1:' + PORT + '/');
  console.log('  回显      ws://127.0.0.1:' + PORT + '/ws');
  console.log('  聊天      ws://127.0.0.1:' + PORT + '/chat?name=小明');
  console.log('  定时推送  ws://127.0.0.1:' + PORT + '/tick?interval=2000');
  console.log('  二进制    ws://127.0.0.1:' + PORT + '/binary');
  console.log('  鉴权      ws://127.0.0.1:' + PORT + '/secure?token=demo-token');
  console.log('  ------------------------------------------------');
  console.log('  MoveSee Post：导入 -> examples\\WebSocket示例.json -> 打开任一条 -> 连接');
  console.log('  按 Ctrl+C 停止');
  console.log('');
  console.log('WS_SERVER_READY');
});

process.on('SIGINT', () => {
  log('收到 Ctrl+C，关闭服务');
  process.exit(0);
});
