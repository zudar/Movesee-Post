const http = require('http');
const zlib = require('zlib');
const { WebSocketServer } = require('ws');

const server = http.createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks).toString('utf8');

    if (req.url.startsWith('/echo')) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ method: req.method, url: req.url, ct: req.headers['content-type'] || '', headers: req.headers, body }));
      return;
    }
    if (req.url === '/redirect') {
      res.writeHead(302, { Location: '/target' });
      res.end();
      return;
    }
    if (req.url === '/target') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, auth: req.headers.authorization || '' }));
      return;
    }
    if (req.url === '/gzip') {
      const buf = zlib.gzipSync(Buffer.from(JSON.stringify({ gzipped: true, msg: '解压成功' })));
      res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip' });
      res.end(buf);
      return;
    }
    if (req.url === '/404') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
      return;
    }
    if (req.url.startsWith('/cn')) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ 名称: '张三', 城市: '上海', ok: true }));
      return;
    }
    if (req.url.startsWith('/gbk')) {
      // 用 GBK 输出中文，charset 标注 gbk，用来验证编码切换
      const body = Buffer.from([0x7b, 0x22, 0xc3, 0xfb, 0xb3, 0xc6, 0x22, 0x3a, 0x22, 0xd5, 0xc5, 0xc8, 0xfd, 0x22, 0x7d]); // {"名称":"张三"}
      res.writeHead(200, { 'Content-Type': 'application/json; charset=gbk' });
      res.end(body);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
  });
});

const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (socket) => {
  socket.send(JSON.stringify({ type: 'welcome', ts: Date.now() }));
  socket.on('message', (data) => {
    socket.send(JSON.stringify({ type: 'echo', got: data.toString(), ts: Date.now() }));
  });
});

server.listen(8787, '127.0.0.1', () => console.log('TEST_SERVER_READY (http + ws)'));
setTimeout(() => process.exit(0), 180000);
