'use strict';

const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const zlib = require('zlib');
const vm = require('vm');
const WebSocket = require('ws');
const { execFile } = require('child_process');
const docxLib = require('docx');

const SMOKE = process.argv.includes('--smoke');
const SHOT = process.argv.includes('--shot');
const APP_TITLE = 'MoveSee Post - API 调试工具';

/* 改名 MoveSee Post 后仍沿用原数据目录（Roaming\\MiniPost），老数据不会丢；
   测试用的 --user-data-dir 不覆盖，保证冒烟不污染真实数据 */
app.setName('MoveSee Post');
if (!process.argv.some((a) => a.indexOf('--user-data-dir') === 0)) {
  try {
    app.setPath('userData', path.join(app.getPath('appData'), 'MiniPost'));
  } catch (e) {}
}

/* ------------------------------------------------------------------ */
/* 本地数据存储                                                        */
/* ------------------------------------------------------------------ */

function dataFile() {
  return path.join(app.getPath('userData'), 'minipost-data.json');
}

function loadStore() {
  try {
    const raw = fs.readFileSync(dataFile(), 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

function saveStore(data) {
  const file = dataFile();
  const tmp = file + '.tmp';
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
  return true;
}

/* ------------------------------------------------------------------ */
/* HTTP 请求引擎                                                       */
/* ------------------------------------------------------------------ */

const TEXTUAL = /^(text\/|application\/(json|xml|javascript|x-www-form-urlencoded|graphql|x-ndjson|problem\+json)|image\/svg)/i;

function hasHeader(headers, name) {
  return Object.keys(headers).some((k) => k.toLowerCase() === name.toLowerCase());
}

function buildBody(body) {
  body = body || { mode: 'none' };
  if (body.mode === 'none') return { buffer: null, contentType: null };

  if (body.mode === 'raw') {
    const text = body.text || '';
    const types = {
      json: 'application/json',
      text: 'text/plain',
      xml: 'application/xml',
      html: 'text/html',
      javascript: 'application/javascript',
      graphql: 'application/json'
    };
    return { buffer: Buffer.from(text, 'utf8'), contentType: types[body.rawType] || 'text/plain' };
  }

  if (body.mode === 'urlencoded') {
    const params = new URLSearchParams();
    (body.params || [])
      .filter((p) => p.enabled !== false && p.key)
      .forEach((p) => params.append(p.key, p.value == null ? '' : String(p.value)));
    return {
      buffer: Buffer.from(params.toString(), 'utf8'),
      contentType: 'application/x-www-form-urlencoded'
    };
  }

  if (body.mode === 'formdata') {
    const boundary = '----MiniPostBoundary' + Date.now().toString(16) + Math.random().toString(16).slice(2);
    const chunks = [];
    for (const p of (body.params || []).filter((p) => p.enabled !== false && p.key)) {
      if (p.type === 'file' && p.filePath) {
        let buf;
        try {
          buf = fs.readFileSync(p.filePath);
        } catch (e) {
          return { error: '无法读取文件：' + p.filePath };
        }
        const filename = path.basename(p.filePath);
        chunks.push(
          Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="${p.key}"; filename="${filename}"\r\n` +
              `Content-Type: application/octet-stream\r\n\r\n`
          ),
          buf,
          Buffer.from('\r\n')
        );
      } else {
        chunks.push(
          Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="${p.key}"\r\n\r\n${p.value == null ? '' : p.value}\r\n`
          )
        );
      }
    }
    chunks.push(Buffer.from(`--${boundary}--\r\n`));
    return {
      buffer: Buffer.concat(chunks),
      contentType: `multipart/form-data; boundary=${boundary}`
    };
  }

  if (body.mode === 'binary') {
    if (!body.filePath) return { error: '未选择二进制文件' };
    try {
      return { buffer: fs.readFileSync(body.filePath), contentType: 'application/octet-stream' };
    } catch (e) {
      return { error: '无法读取文件：' + body.filePath };
    }
  }

  return { buffer: null, contentType: null };
}

function applyAuth(headers, auth, urlObj) {
  auth = auth || { type: 'none' };
  if (auth.type === 'bearer' && auth.token) {
    headers['Authorization'] = 'Bearer ' + auth.token;
  } else if (auth.type === 'basic') {
    const raw = `${auth.username || ''}:${auth.password || ''}`;
    headers['Authorization'] = 'Basic ' + Buffer.from(raw, 'utf8').toString('base64');
  } else if (auth.type === 'apikey' && auth.key) {
    if (auth.in === 'query') {
      urlObj.searchParams.append(auth.key, auth.value == null ? '' : auth.value);
    } else {
      headers[auth.key] = auth.value == null ? '' : auth.value;
    }
  }
}

function doOnce(targetUrl, method, headers, bodyBuffer, verifyTLS, timeout) {
  return new Promise((resolve) => {
    let urlObj;
    try {
      urlObj = new URL(targetUrl);
    } catch (e) {
      resolve({ error: 'URL 无法解析：' + targetUrl });
      return;
    }
    if (!/^https?:$/.test(urlObj.protocol)) {
      resolve({ error: '仅支持 http / https 协议' });
      return;
    }

    const isHttps = urlObj.protocol === 'https:';
    const lib = isHttps ? https : http;
    const opts = {
      method,
      headers,
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      rejectUnauthorized: verifyTLS !== false
    };
    if (isHttps) opts.servername = urlObj.hostname;

    const startAt = process.hrtime.bigint();
    let settled = false;
    const done = (v) => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };

    const req = lib.request(opts, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const endAt = process.hrtime.bigint();
        done({
          status: res.statusCode,
          statusText: res.statusMessage || '',
          httpVersion: res.httpVersion || '1.1',
          rawHeaders: res.rawHeaders || [],
          body: Buffer.concat(chunks),
          timeMs: Number(endAt - startAt) / 1e6,
          url: targetUrl,
          sent: captureSent(req, method, opts.path)
        });
      });
      res.on('error', (e) => done({ error: '读取响应失败：' + e.message }));
    });

    req.setTimeout(timeout || 30000, () => {
      req.destroy(new Error('请求超时（' + (timeout || 30000) + 'ms）'));
    });
    req.on('error', (e) => {
      let msg = e.message || String(e);
      if (e.code === 'ENOTFOUND') msg = '域名解析失败：' + urlObj.hostname;
      else if (e.code === 'ECONNREFUSED') msg = '连接被拒绝：' + urlObj.host + '（服务未启动？）';
      else if (e.code === 'CERT_HAS_EXPIRED' || /certificate/i.test(msg)) msg += '（证书校验失败，可在「设置」中关闭证书校验）';
      else if (e.code === 'ETIMEDOUT') msg = '连接超时';
      done({ error: msg });
    });

    if (bodyBuffer && bodyBuffer.length) req.write(bodyBuffer);
    req.end();
  });
}

function captureSent(req, method, pathStr) {
  const out = { requestLine: method + ' ' + pathStr + ' HTTP/1.1', headers: [] };
  let captured = {};
  try {
    captured = req.getHeaders();
  } catch (e) {}
  let names = [];
  try {
    names = req.getRawHeaderNames ? req.getRawHeaderNames() : Object.keys(captured);
  } catch (e) {
    names = Object.keys(captured);
  }

  const push = (name, value) => {
    if (value === undefined || value === null) return;
    const v = Array.isArray(value) ? value.join(', ') : String(value);
    out.headers.push({ key: name, value: v });
  };

  // Host 排在真实报文第一个（Node 内部补充）
  if (captured.host !== undefined && !names.some((n) => n.toLowerCase() === 'host')) {
    push('Host', captured.host);
  }
  names.forEach((n) => {
    const key = n;
    const v = captured[key.toLowerCase()];
    push(key === key.toLowerCase() ? canonicalHeader(key) : key, v);
  });
  return out;
}

const HEADER_CASE = {
  host: 'Host',
  connection: 'Connection',
  'content-type': 'Content-Type',
  'content-length': 'Content-Length',
  'user-agent': 'User-Agent',
  accept: 'Accept',
  'accept-encoding': 'Accept-Encoding',
  'accept-language': 'Accept-Language',
  authorization: 'Authorization',
  cookie: 'Cookie',
  referer: 'Referer',
  origin: 'Origin',
  'cache-control': 'Cache-Control',
  'if-none-match': 'If-None-Match'
};

function canonicalHeader(lower) {
  return HEADER_CASE[lower] || lower;
}

function headerListToObject(rawHeaders) {
  const out = [];
  for (let i = 0; i < rawHeaders.length; i += 2) {
    out.push({ key: rawHeaders[i], value: rawHeaders[i + 1] });
  }
  return out;
}

function decodeContent(buf, headerList) {
  const enc = (headerList.find((h) => h.key.toLowerCase() === 'content-encoding') || {}).value || '';
  const e = enc.toLowerCase().trim();
  try {
    if (e === 'gzip' || e === 'x-gzip') return zlib.gunzipSync(buf);
    if (e === 'deflate') {
      try {
        return zlib.inflateSync(buf);
      } catch (err) {
        return zlib.inflateRawSync(buf);
      }
    }
    if (e === 'br') return zlib.brotliDecompressSync(buf);
  } catch (err) {
    /* 解压失败就直接返回原始字节 */
  }
  return buf;
}

function decodeText(buf, contentType) {
  const m = /charset\s*=\s*["']?([\w-]+)/i.exec(contentType || '');
  let cs = m ? m[1].toLowerCase() : 'utf-8';
  if (cs === 'gbk' || cs === 'gb2312') cs = 'gb18030';
  try {
    return new TextDecoder(cs).decode(buf);
  } catch (e) {
    try {
      return new TextDecoder('utf-8').decode(buf);
    } catch (e2) {
      return buf.toString('utf8');
    }
  }
}

async function handleSend(payload) {
  const req = payload || {};
  const settings = req.settings || {};
  const timeout = Number(settings.timeout) > 0 ? Number(settings.timeout) : 30000;
  const followRedirects = settings.followRedirects !== false;
  const verifyTLS = settings.verifyTLS !== false;

  let urlStr = (req.url || '').trim();
  if (!urlStr) return { ok: false, error: '请先输入请求 URL' };
  if (!/^[a-zA-Z][\w+.-]*:\/\//.test(urlStr)) urlStr = 'http://' + urlStr;

  const built = buildBody(req.body);
  if (built.error) return { ok: false, error: built.error };

  const headers = {};
  (req.headers || [])
    .filter((h) => h.enabled !== false && h.key)
    .forEach((h) => {
      headers[h.key] = h.value == null ? '' : String(h.value);
    });

  let method = (req.method || 'GET').toUpperCase();

  let urlObj;
  try {
    urlObj = new URL(urlStr);
  } catch (e) {
    return { ok: false, error: 'URL 无法解析：' + urlStr };
  }

  applyAuth(headers, req.auth, urlObj);
  urlStr = urlObj.toString();

  // URL 上的查询参数（params 表里未同步到 URL 的部分）
  const extraParams = (req.params || []).filter(
    (p) => p.enabled !== false && p.key && !urlObj.searchParams.has(p.key)
  );
  if (extraParams.length) {
    extraParams.forEach((p) => urlObj.searchParams.append(p.key, p.value == null ? '' : String(p.value)));
    urlStr = urlObj.toString();
  }

  if (built.contentType && !hasHeader(headers, 'content-type')) headers['Content-Type'] = built.contentType;
  if (built.buffer) headers['Content-Length'] = String(built.buffer.length);
  else if (method !== 'GET' && method !== 'HEAD' && !hasHeader(headers, 'content-length')) {
    // 允许空 body
  }
  if (!hasHeader(headers, 'user-agent')) headers['User-Agent'] = 'MoveSeePost/1.0 (Electron)';
  if (!hasHeader(headers, 'accept')) headers['Accept'] = '*/*';
  if (!hasHeader(headers, 'accept-encoding')) headers['Accept-Encoding'] = 'gzip, deflate, br';
  if (!hasHeader(headers, 'connection')) headers['Connection'] = 'keep-alive';

  const redirects = [];
  const hops = [];
  let curUrl = urlStr;
  let curMethod = method;
  let curBody = built.buffer;
  let curHeaders = headers;
  let last = null;

  for (let i = 0; i <= 10; i++) {
    last = await doOnce(curUrl, curMethod, curHeaders, curBody, verifyTLS, timeout);
    if (last.error) return { ok: false, error: last.error };
    if (last.sent) hops.push({ url: curUrl, method: curMethod, httpVersion: last.httpVersion || '1.1', ...last.sent });

    const hdrs = headerListToObject(last.rawHeaders);
    const loc = (hdrs.find((h) => h.key.toLowerCase() === 'location') || {}).value;
    const isRedirect = [301, 302, 303, 307, 308].includes(last.status) && loc;

    if (isRedirect && followRedirects && i < 10) {
      let nextUrl;
      try {
        nextUrl = new URL(loc, curUrl).toString();
      } catch (e) {
        break;
      }
      redirects.push({ from: curUrl, status: last.status, to: nextUrl });
      const nextHeaders = Object.assign({}, curHeaders);
      if (last.status === 303 || ((last.status === 301 || last.status === 302) && curMethod === 'POST')) {
        curMethod = 'GET';
        curBody = null;
        delete nextHeaders['Content-Length'];
        delete nextHeaders['Content-Type'];
        Object.keys(nextHeaders).forEach((k) => {
          if (k.toLowerCase() === 'content-length' || k.toLowerCase() === 'content-type') delete nextHeaders[k];
        });
      }
      curUrl = nextUrl;
      curHeaders = nextHeaders;
      continue;
    }
    break;
  }

  const hdrs = headerListToObject(last.rawHeaders || []);
  const contentType = (hdrs.find((h) => h.key.toLowerCase() === 'content-type') || {}).value || '';
  const decoded = decodeContent(last.body || Buffer.alloc(0), hdrs);
  const isBinary = !!(contentType && !TEXTUAL.test(contentType));

  const out = {
    ok: true,
    response: {
      status: last.status,
      statusText: last.statusText,
      httpVersion: last.httpVersion || '1.1',
      headers: hdrs,
      timeMs: Math.round(last.timeMs),
      size: (last.body || Buffer.alloc(0)).length,
      bodySize: decoded.length,
      contentType,
      isBinary,
      text: isBinary ? '' : decodeText(decoded, contentType),
      base64: isBinary ? decoded.toString('base64') : '',
      redirects,
      finalUrl: curUrl,
      method: curMethod,
      rawRequest: last.sent || null,
      requestHops: hops,
      requestBodyLength: curBody ? curBody.length : 0
    },
    requestId: req.requestId || null
  };

  if (req.requestId) {
    cacheResponse(req.requestId, decoded, {
      contentType,
      url: curUrl,
      status: last.status,
      filename: suggestFilename(curUrl, contentType)
    });
  }
  return out;
}

/* 响应字节缓存（供「下载」按钮直接落盘，不重复请求） */
const respCache = new Map();
const RESP_CACHE_LIMIT = 300 * 1024 * 1024;
let respCacheBytes = 0;

function cacheResponse(id, buffer, meta) {
  const old = respCache.get(id);
  if (old) {
    respCacheBytes -= old.buffer.length;
    respCache.delete(id);
  }
  if (buffer.length > RESP_CACHE_LIMIT) return;
  respCache.set(id, { buffer, meta, at: Date.now() });
  respCacheBytes += buffer.length;
  while (respCacheBytes > RESP_CACHE_LIMIT && respCache.size > 1) {
    const firstKey = respCache.keys().next().value;
    const item = respCache.get(firstKey);
    respCacheBytes -= item.buffer.length;
    respCache.delete(firstKey);
  }
}

const EXT_BY_TYPE = {
  'application/json': 'json',
  'application/xml': 'xml',
  'text/xml': 'xml',
  'text/html': 'html',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/pdf': 'pdf',
  'application/zip': 'zip',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg'
};

function suggestFilename(url, contentType) {
  let base = 'response';
  try {
    const u = new URL(url);
    const seg = u.pathname.split('/').filter(Boolean).pop();
    if (seg) base = seg.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
  } catch (e) {}
  const type = (contentType || '').split(';')[0].trim().toLowerCase();
  let ext = EXT_BY_TYPE[type];
  if (!ext) {
    if (type.startsWith('image/')) ext = type.slice(6).replace('jpeg', 'jpg');
    else if (type.includes('json')) ext = 'json';
    else if (type.includes('html')) ext = 'html';
    else ext = 'bin';
  }
  if (!/\.\w+$/.test(base)) base += '.' + ext;
  return base;
}

/* ------------------------------------------------------------------ */
/* 用户脚本沙箱（前后置脚本）                                          */
/* ------------------------------------------------------------------ */

const SCRIPT_TIMEOUT = 4000;

function toSerializable(v) {
  if (v === undefined) return null;
  try {
    return JSON.parse(JSON.stringify(v));
  } catch (e) {
    return String(v);
  }
}

/* Postman 风格 pm API 兼容层（最小可用实现） */
function makePm(request, response, env, logs, phase) {
  const log = (...a) => logs.push(a.map((x) => (typeof x === 'string' ? x : safeJson(x))).join(' '));
  const headersObj = () => {
    request.headers = request.headers && typeof request.headers === 'object' ? request.headers : {};
    return request.headers;
  };
  const findKey = (obj, name) =>
    Object.keys(obj).find((k) => k.toLowerCase() === String(name).toLowerCase());

  const headerApi = {
    add: (h) => {
      if (!h || !(h.key || h.name)) return;
      headersObj()[h.key || h.name] = h.value == null ? '' : String(h.value);
    },
    upsert: (h) => headerApi.add(h),
    set: (h) => headerApi.add(h),
    remove: (name) => {
      const obj = headersObj();
      const k = findKey(obj, name);
      if (k) delete obj[k];
    },
    get: (name) => {
      const obj = headersObj();
      const k = findKey(obj, name);
      return k ? obj[k] : undefined;
    },
    has: (name) => !!findKey(headersObj(), name),
    toObject: () => Object.assign({}, headersObj())
  };

  const cookiesObj = () => {
    request.cookies = request.cookies && typeof request.cookies === 'object' ? request.cookies : {};
    return request.cookies;
  };

  const urlApi = {
    toString: () => request.url || '',
    addQueryParams: (arr) => {
      const list = Array.isArray(arr) ? arr : [arr];
      const parts = [];
      list.forEach((p) => {
        const k = p.key || p.name;
        if (!k) return;
        parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(p.value == null ? '' : p.value));
      });
      if (!parts.length) return;
      request.url = (request.url || '') + ((request.url || '').includes('?') ? '&' : '?') + parts.join('&');
    },
    query: { get: (k) => { try { return new URL(request.url).searchParams.get(k); } catch (e) { return null; } } }
  };

  const envApi = (obj) => ({
    get: (k) => (obj[k] === undefined ? undefined : obj[k]),
    set: (k, v) => {
      obj[k] = v == null ? '' : String(v);
    },
    unset: (k) => {
      delete obj[k];
    },
    has: (k) => obj[k] !== undefined,
    toObject: () => Object.assign({}, obj)
  });

  const resp = response
    ? {
        code: response.status,
        status: response.statusText,
        responseTime: response.timeMs,
        responseSize: response.size,
        text: () => response.body,
        json: () => JSON.parse(response.body),
        headers: {
          get: (name) => {
            const h = response.headers || {};
            const k = findKey(h, name);
            return k ? h[k] : undefined;
          },
          has: (name) => !!findKey(response.headers || {}, name)
        },
        toJSON: () => response.json
      }
    : undefined;

  const assert = (v, msg) => {
    if (!v) throw new Error(msg || '断言失败');
  };
  const expect = (actual) => {
    const t = {
      be: (v) => assert(actual === v, '期望等于 ' + JSON.stringify(v) + '，实际 ' + JSON.stringify(actual)),
      equal: (v) => assert(actual === v, '期望等于 ' + JSON.stringify(v) + '，实际 ' + JSON.stringify(actual)),
      eql: (v) => assert(safeJson(actual) === safeJson(v), '期望深度等于 ' + JSON.stringify(v)),
      include: (v) => assert(String(actual).includes(String(v)), '期望包含 ' + v),
      have: { property: (k) => assert(actual && actual[k] !== undefined, '期望包含属性 ' + k) },
      above: (v) => assert(Number(actual) > Number(v), '期望大于 ' + v),
      below: (v) => assert(Number(actual) < Number(v), '期望小于 ' + v),
      get ok() {
        assert(!!actual, '期望为真');
        return true;
      },
      get true() {
        assert(actual === true, '期望为 true');
        return true;
      },
      get false() {
        assert(actual === false, '期望为 false');
        return true;
      }
    };
    return {
      to: t,
      not: {
        be: (v) => assert(actual !== v, '期望不等于 ' + JSON.stringify(v)),
        include: (v) => assert(!String(actual).includes(String(v)), '期望不包含 ' + v)
      }
    };
  };

  return {
    environment: envApi(env || {}),
    globals: envApi(env || {}),
    variables: Object.assign(envApi(env || {}), {
      replaceIn: (s) => String(s).replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (m, k) => ((env || {})[k] === undefined ? m : (env || {})[k]))
    }),
    request: {
      url: urlApi,
      headers: headerApi,
      method: request.method,
      body: { raw: request.body && request.body.text, mode: request.body && request.body.mode }
    },
    response: resp,
    cookies: {
      get: (k) => cookiesObj()[k],
      set: (k, v) => {
        cookiesObj()[k] = v;
      },
      has: (k) => cookiesObj()[k] !== undefined
    },
    test: (name, fn) => {
      try {
        fn();
        logs.push('✓ ' + name);
      } catch (e) {
        logs.push('✗ ' + name + '：' + ((e && e.message) || e));
      }
    },
    expect,
    info: { eventName: phase === 'post' ? 'test' : 'prerequest' },
    sendRequest: () => log('[pm.sendRequest] 沙箱内暂不支持发起新请求')
  };
}

function safeJson(v) {
  try {
    return JSON.stringify(v);
  } catch (e) {
    return String(v);
  }
}

function runUserScript({ code, phase, request, response, env, prev }) {
  if (!code || !String(code).trim()) {
    return { ok: true, skipped: true, request: request || null, output: null, logs: [] };
  }

  const logs = [];
  const stringify = (a) =>
    a
      .map((x) => {
        if (typeof x === 'string') return x;
        try {
          return JSON.stringify(x);
        } catch (e) {
          return String(x);
        }
      })
      .join(' ');

  const sandbox = {
    request: toSerializable(request) || {},
    response: response ? toSerializable(response) : null,
    prev: prev === undefined ? null : toSerializable(prev),
    env: toSerializable(env) || {},
    envList: Object.keys(toSerializable(env) || {}).map((k) => ({ key: k, value: String(toSerializable(env)[k]), enabled: true })),
    phase: phase || 'pre',
    console: {
      log: (...a) => logs.push(stringify(a)),
      info: (...a) => logs.push(stringify(a)),
      warn: (...a) => logs.push('[warn] ' + stringify(a)),
      error: (...a) => logs.push('[error] ' + stringify(a))
    },
    JSON,
    Math,
    Date,
    Number,
    String,
    Boolean,
    Object,
    Array,
    RegExp,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    encodeURIComponent,
    decodeURIComponent,
    encodeURI,
    decodeURI,
    btoa,
    atob
  };

  let output = null;
  try {
    sandbox.pm = makePm(sandbox.request, sandbox.response, sandbox.env, logs, phase);
    sandbox.postman = sandbox.pm;
    const ctx = vm.createContext(sandbox);
    const wrapped = '(function(request, response, env, console, pm, phase, envList, prev){\n' + code + '\n})';
    const fn = vm.runInContext(wrapped, ctx, { timeout: SCRIPT_TIMEOUT });
    if (typeof fn !== 'function') throw new Error('脚本必须是可执行语句');
    output = fn(sandbox.request, sandbox.response, sandbox.env, sandbox.console, sandbox.pm, sandbox.phase, sandbox.envList, sandbox.prev);
  } catch (e) {
    return {
      ok: false,
      error: (e && e.message) || String(e),
      request: toSerializable(sandbox.request),
      env: toSerializable(sandbox.env),
      logs
    };
  }

  return {
    ok: true,
    request: toSerializable(sandbox.request),
    output: output === undefined ? null : toSerializable(output),
    env: toSerializable(sandbox.env),
    logs
  };
}

/* ------------------------------------------------------------------ */
/* WebSocket 连接池                                                    */
/* ------------------------------------------------------------------ */

const wsConns = new Map();

function wsEmit(msg) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('ws:event', msg);
  }
}

/* ------------------------------------------------------------------ */
/* 窗口                                                                */
/* ------------------------------------------------------------------ */

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 980,
    minHeight: 600,
    show: false,
    backgroundColor: '#1b1c1f',
    title: APP_TITLE,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });

  Menu.setApplicationMenu(null);

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    if (!SMOKE && !SHOT) mainWindow.show();
  });

  if (SHOT) {
    mainWindow.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          if (process.env.MINIPOST_SHOT_SEND) {
            await mainWindow.webContents.executeJavaScript(
              'window.__DEMO_SEND__(' + JSON.stringify(process.env.MINIPOST_SHOT_SEND) + ')'
            );
            await new Promise((r) => setTimeout(r, Number(process.env.MINIPOST_SHOT_WAIT || 3500)));
          }
          if (process.env.MINIPOST_SHOT_JS) {
            await mainWindow.webContents.executeJavaScript(process.env.MINIPOST_SHOT_JS);
            await new Promise((r) => setTimeout(r, Number(process.env.MINIPOST_SHOT_WAIT || 1200)));
          }
          const img = await mainWindow.webContents.capturePage();
          const out = process.env.MINIPOST_SHOT || path.join(__dirname, 'tests', 'shot.png');
          fs.writeFileSync(out, img.toPNG());
          console.log('SHOT_SAVED ' + out);
        } catch (e) {
          console.log('SHOT_ERROR ' + String(e));
        }
        app.exit(0);
      }, 1800);
    });
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  if (SMOKE) {    mainWindow.webContents.once('did-finish-load', async () => {
      let result = {};
      try {
        result = await mainWindow.webContents.executeJavaScript('window.__SMOKE__ ? window.__SMOKE__() : {noSmokeHook:true}');
      } catch (e) {
        result = { smokeError: String(e) };
      }
      console.log('SMOKE_RESULT ' + JSON.stringify(result));
      const runHook = async (expr, label) => {
        try {
          const out = await mainWindow.webContents.executeJavaScript(expr);
          console.log(label + ' ' + JSON.stringify(out));
        } catch (e) {
          console.log(label + '_ERROR ' + String(e));
        }
      };
      await runHook('window.__SMOKE_CURL__ ? window.__SMOKE_CURL__() : null', 'SMOKE_CURL');
      await runHook('window.__SMOKE_SCRIPT__ ? window.__SMOKE_SCRIPT__() : null', 'SMOKE_SCRIPT');
      if (process.env.MINIPOST_NET_TEST) {
        await runHook(
          'window.__SMOKE_NET__ ? window.__SMOKE_NET__(' + JSON.stringify(process.env.MINIPOST_NET_TEST) + ') : null',
          'SMOKE_NET'
        );
      }
      if (process.env.MINIPOST_WS_TEST) {
        await runHook(
          'window.__SMOKE_WS__ ? window.__SMOKE_WS__(' + JSON.stringify(process.env.MINIPOST_WS_TEST) + ') : null',
          'SMOKE_WS'
        );
      }
      if (process.env.MINIPOST_V3) {
        await runHook(
          'window.__SMOKE_V3__ ? window.__SMOKE_V3__(' + JSON.stringify(process.env.MINIPOST_V3) + ') : null',
          'SMOKE_V3'
        );
      }
      if (process.env.MINIPOST_SCRIPT_FLOW) {
        await runHook(
          'window.__SMOKE_SCRIPTFLOW__ ? window.__SMOKE_SCRIPTFLOW__(' + JSON.stringify(process.env.MINIPOST_SCRIPT_FLOW) + ') : null',
          'SMOKE_SCRIPTFLOW'
        );
      }
      if (process.env.MINIPOST_V4) {
        await runHook(
          'window.__SMOKE_V4__ ? window.__SMOKE_V4__(' + JSON.stringify(process.env.MINIPOST_V4) + ') : null',
          'SMOKE_V4'
        );
      }
      if (process.env.MINIPOST_V5) {
        await runHook(
          'window.__SMOKE_V5__ ? window.__SMOKE_V5__(' + JSON.stringify(process.env.MINIPOST_V5) + ') : null',
          'SMOKE_V5'
        );
      }
      if (process.env.MINIPOST_V6) {
        await runHook(
          'window.__SMOKE_V6__ ? window.__SMOKE_V6__(' + JSON.stringify(process.env.MINIPOST_V6) + ') : null',
          'SMOKE_V6'
        );
      }
      if (process.env.MINIPOST_V13) {
        await runHook(
          'window.__SMOKE_V13__ ? window.__SMOKE_V13__(' + JSON.stringify(process.env.MINIPOST_V13 === '1' ? '' : process.env.MINIPOST_V13) + ') : null',
          'SMOKE_V13'
        );
      }
      if (process.env.MINIPOST_V12) {
        await runHook('window.__SMOKE_V12__ ? window.__SMOKE_V12__() : null', 'SMOKE_V12');
      }
      if (process.env.MINIPOST_WS2) {
        await runHook('window.__SMOKE_WS2__ ? window.__SMOKE_WS2__(' + JSON.stringify(process.env.MINIPOST_WS2) + ') : null', 'SMOKE_WS2');
      }
      if (process.env.MINIPOST_V10) {
        await runHook('window.__SMOKE_V10__ ? window.__SMOKE_V10__() : null', 'SMOKE_V10');
      }
      if (process.env.MINIPOST_V9) {
        await runHook('window.__SMOKE_V9__ ? window.__SMOKE_V9__() : null', 'SMOKE_V9');
      }
      if (process.env.MINIPOST_V8) {
        await runHook('window.__SMOKE_V8__ ? window.__SMOKE_V8__() : null', 'SMOKE_V8');
      }
      if (process.env.MINIPOST_V7) {
        await runHook(
          'window.__SMOKE_V7__ ? window.__SMOKE_V7__(' + JSON.stringify(process.env.MINIPOST_V7) + ') : null',
          'SMOKE_V7'
        );
      }
      if (process.env.MINIPOST_E2E) {
        const e2eArg = process.env.MINIPOST_E2E === '1' ? '' : process.env.MINIPOST_E2E;
        await runHook(
          'window.__SMOKE_E2E__ ? window.__SMOKE_E2E__(' + JSON.stringify(e2eArg) + ') : null',
          'SMOKE_E2E'
        );
      }
      setTimeout(() => app.exit(0), 300);
    });
    mainWindow.webContents.on('console-message', (_e, _lvl, message) => {
      console.log('[renderer] ' + message);
    });
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

/* ------------------------------------------------------------------ */
/* IPC                                                                 */
/* ------------------------------------------------------------------ */

ipcMain.handle('store:load', () => ({ ok: true, data: loadStore() }));

ipcMain.handle('store:save', (_e, data) => {
  try {
    saveStore(data);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
});

ipcMain.handle('http:send', async (_e, payload) => {
  try {
    return await handleSend(payload);
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
});

ipcMain.handle('dialog:openFile', async (_e, opts) => {
  const r = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: (opts && opts.filters) || [{ name: '所有文件', extensions: ['*'] }]
  });
  if (r.canceled || !r.filePaths.length) return { ok: false, canceled: true };
  return { ok: true, filePath: r.filePaths[0] };
});

ipcMain.handle('file:read', async (_e, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return { ok: true, content };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
});

ipcMain.handle('dialog:saveFile', async (_e, { defaultName, content, filters }) => {
  if (process.env.MINIPOST_MD_OUT && /\.md$/i.test(defaultName || '')) {
    try {
      fs.writeFileSync(process.env.MINIPOST_MD_OUT, content, 'utf8');
      return { ok: true, filePath: process.env.MINIPOST_MD_OUT };
    } catch (e) {
      return { ok: false, error: String(e.message || e) };
    }
  }
  const r = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultName || 'output.txt',
    filters: filters || [{ name: '所有文件', extensions: ['*'] }]
  });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  try {
    fs.writeFileSync(r.filePath, content, 'utf8');
    return { ok: true, filePath: r.filePath };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
});

ipcMain.handle('script:run', (_e, payload) => {
  try {
    return runUserScript(payload || {});
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e), logs: [] };
  }
});

ipcMain.handle('ws:connect', async (_e, opts) => {
  const { id, url, headers, protocols, verifyTLS } = opts || {};
  try {
    if (wsConns.has(id)) {
      try {
        wsConns.get(id).terminate();
      } catch (e) {}
      wsConns.delete(id);
    }
    const wsOpts = { headers: headers || {}, rejectUnauthorized: verifyTLS !== false, handshakeTimeout: 15000 };
    const ws =
      protocols && protocols.length ? new WebSocket(url, protocols, wsOpts) : new WebSocket(url, wsOpts);
    wsConns.set(id, ws);

    ws.on('open', () => wsEmit({ id, type: 'open', ts: Date.now() }));
    ws.on('message', (data, isBinary) => {
      let text = '';
      let b64 = '';
      const size = data.length;
      if (isBinary) {
        b64 = data.toString('base64');
        text = '（二进制 ' + size + ' 字节）';
      } else {
        text = data.toString();
      }
      wsEmit({ id, type: 'message', data: text, base64: b64.slice(0, 200000), binary: !!isBinary, size, ts: Date.now() });
    });
    ws.on('pong', () => wsEmit({ id, type: 'pong', ts: Date.now() }));
    ws.on('close', (code, reason) => {
      wsConns.delete(id);
      wsEmit({ id, type: 'close', code, reason: reason ? reason.toString() : '', ts: Date.now() });
    });
    ws.on('error', (err) => {
      wsEmit({ id, type: 'error', message: (err && err.message) || String(err), ts: Date.now() });
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
});

ipcMain.handle('ws:send', (_e, { id, data }) => {
  const ws = wsConns.get(id);
  if (!ws || ws.readyState !== WebSocket.OPEN) return { ok: false, error: '连接未就绪' };
  try {
    ws.send(data);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
});

ipcMain.handle('ws:close', (_e, { id }) => {
  const ws = wsConns.get(id);
  if (!ws) return { ok: true };
  try {
    ws.close(1000, 'client close');
  } catch (e) {}
  return { ok: true };
});

ipcMain.handle('ws:ping', (_e, { id }) => {
  const ws = wsConns.get(id);
  if (!ws || ws.readyState !== WebSocket.OPEN) return { ok: false };
  try {
    ws.ping();
    return { ok: true };
  } catch (e) {
    return { ok: false };
  }
});

/* 用指定编码重新解码已缓存的响应字节（解决乱码） */
ipcMain.handle('http:redecode', (_e, { requestId, encoding, contentType }) => {
  const item = respCache.get(requestId);
  if (!item) return { ok: false, error: '响应内容已过期，请重新发送请求后再切换编码' };
  let cs = encoding && encoding !== 'auto' ? String(encoding).toLowerCase() : '';
  if (!cs) {
    const m = /charset\s*=\s*["']?([\w-]+)/i.exec(contentType || item.meta.contentType || '');
    cs = m ? m[1].toLowerCase() : 'utf-8';
  }
  if (cs === 'gbk' || cs === 'gb2312') cs = 'gb18030';
  try {
    const text = new TextDecoder(cs).decode(item.buffer);
    return { ok: true, text, used: cs };
  } catch (e) {
    return { ok: false, error: '不支持的编码：' + cs + '（' + ((e && e.message) || e) + '）' };
  }
});

/* 响应体直接落盘（不重复请求） */
ipcMain.handle('http:download', async (_e, { requestId, defaultName }) => {
  const item = respCache.get(requestId);
  if (!item) return { ok: false, error: '响应内容已过期，请重新发送请求后再下载' };
  // 测试模式：跳过保存对话框
  if (process.env.MINIPOST_DL_OUT) {
    try {
      fs.writeFileSync(process.env.MINIPOST_DL_OUT, item.buffer);
      return { ok: true, filePath: process.env.MINIPOST_DL_OUT, bytes: item.buffer.length };
    } catch (e) {
      return { ok: false, error: String(e.message || e) };
    }
  }
  const r = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultName || item.meta.filename || 'response.bin',
    filters: [{ name: '所有文件', extensions: ['*'] }]
  });
  if (r.canceled || !r.filePath) return { ok: false, canceled: true };
  try {
    fs.writeFileSync(r.filePath, item.buffer);
    return { ok: true, filePath: r.filePath, bytes: item.buffer.length };
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  }
});

/* 命令行脚本执行（前置用 {reqData}，后置用 {resData}） */
ipcMain.handle('cmd:run', (_e, payload) => {
  return new Promise((resolve) => {
    const { command, reqData, resData, timeout } = payload || {};
    if (!command || !String(command).trim()) return resolve({ ok: false, error: '命令为空' });

    const tmpDir = app.getPath('temp');
    const stamp = Date.now() + '-' + Math.random().toString(16).slice(2, 6);
    const reqJson = JSON.stringify(reqData || {}, null, 2);
    const resJson = JSON.stringify(resData || {}, null, 2);
    let reqFile = '';
    let resFile = '';
    try {
      reqFile = path.join(tmpDir, 'minipost-req-' + stamp + '.json');
      resFile = path.join(tmpDir, 'minipost-res-' + stamp + '.json');
      fs.writeFileSync(reqFile, reqJson, 'utf8');
      fs.writeFileSync(resFile, resJson, 'utf8');
    } catch (e) {}

    const psQuote = (s) => "'" + String(s).replace(/'/g, "''") + "'";
    let cmd = String(command);
    if (reqFile) cmd = cmd.split('{reqDataFile}').join(psQuote(reqFile));
    if (resFile) cmd = cmd.split('{resDataFile}').join(psQuote(resFile));
    cmd = cmd.split('{reqData}').join(psQuote(reqJson));
    cmd = cmd.split('{resData}').join(psQuote(resJson));
    if (process.platform === 'win32') {
      // 统一 UTF-8 输出，避免中文乱码
      cmd = "$ProgressPreference='SilentlyContinue'; try { [Console]::OutputEncoding=[Text.Encoding]::UTF8; $OutputEncoding=[Text.Encoding]::UTF8 } catch {}; " + cmd;
    }

    const isWin = process.platform === 'win32';
    const file = isWin ? 'powershell.exe' : '/bin/sh';
    let args;
    if (isWin) {
      // 用 -EncodedCommand 传脚本（UTF-16LE base64）：脚本里的中文不会被命令行代码页吃掉；
      // 再在脚本开头把输出编码统一成 UTF-8
      const pre =
        "$ProgressPreference='SilentlyContinue'; " +
        'try { [Console]::OutputEncoding=[Text.Encoding]::UTF8; $OutputEncoding=[Text.Encoding]::UTF8 } catch {}; ';
      args = ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(pre + cmd, 'utf16le').toString('base64')];
    } else {
      args = ['-c', cmd];
    }

    // PowerShell 重定向 stderr 时会输出 CLIXML，取出其中的错误文本还原成可读多行
    const cleanStderr = (text) => {
      const s = String(text || '');
      if (s.indexOf('#< CLIXML') < 0) return s;
      const parts = [];
      const re = /<S S="Error">([\s\S]*?)<\/S>/g;
      let m;
      while ((m = re.exec(s))) parts.push(m[1]);
      if (!parts.length) return s;
      return parts
        .join('')
        .replace(/_x([0-9A-Fa-f]{4})_/g, (_x, hex) => String.fromCharCode(parseInt(hex, 16)))
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, '&')
        .trim();
    };

    // Windows 上子进程输出可能是 UTF-8，也可能是本地代码页（GBK），逐级兜底解码
    const decodeOut = (buf) => {
      if (buf == null) return '';
      if (typeof buf === 'string') return buf;
      if (!Buffer.isBuffer(buf)) return String(buf);
      const utf8 = buf.toString('utf8');
      if (utf8.indexOf('\uFFFD') < 0) return utf8;
      try {
        return new TextDecoder('gbk').decode(buf);
      } catch (e) {
        try {
          return new TextDecoder('gb18030').decode(buf);
        } catch (e2) {
          return utf8;
        }
      }
    };

    const cleanup = () => {
      try {
        if (reqFile) fs.unlinkSync(reqFile);
      } catch (e) {}
      try {
        if (resFile) fs.unlinkSync(resFile);
      } catch (e) {}
    };

    execFile(
      file,
      args,
      { timeout: Number(timeout) > 0 ? Number(timeout) : 20000, maxBuffer: 16 * 1024 * 1024, windowsHide: true, cwd: app.getPath('home'), encoding: 'buffer' },
      (err, stdout, stderr) => {
        cleanup();
        const errText = cleanStderr(decodeOut(stderr));
        resolve({
          ok: !err,
          error: err ? errText.trim() || String(err.message || err) : null,
          killed: !!(err && err.killed),
          stdout: decodeOut(stdout),
          stderr: errText
        });
      }
    );
  });
});

/* 导出接口文档为 docx */
ipcMain.handle('doc:exportDocx', async (_e, { model, defaultName }) => {
  try {
    const {
      Document,
      Packer,
      Paragraph,
      TextRun,
      HeadingLevel,
      Table,
      TableRow,
      TableCell,
      WidthType,
      ShadingType,
      BorderStyle,
      AlignmentType
    } = docxLib;

    const cell = (text, opts = {}) =>
      new TableCell({
        width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
        shading: opts.header ? { type: ShadingType.CLEAR, fill: 'F2F2F2' } : undefined,
        margins: { top: 60, bottom: 60, left: 80, right: 80 },
        children: [
          new Paragraph({
            children: [new TextRun({ text: String(text == null ? '' : text), bold: !!opts.header, size: 19, font: opts.mono ? 'Consolas' : 'Microsoft YaHei' })]
          })
        ]
      });

    const table = (headers, rows, widths) =>
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 2, color: 'DDDDDD' },
          bottom: { style: BorderStyle.SINGLE, size: 2, color: 'DDDDDD' },
          left: { style: BorderStyle.SINGLE, size: 2, color: 'DDDDDD' },
          right: { style: BorderStyle.SINGLE, size: 2, color: 'DDDDDD' },
          insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: 'EEEEEE' },
          insideVertical: { style: BorderStyle.SINGLE, size: 2, color: 'EEEEEE' }
        },
        rows: [
          new TableRow({ children: headers.map((h, i) => cell(h, { header: true, width: widths && widths[i] })) }),
          ...rows.map((r) => new TableRow({ children: r.map((c, i) => cell(c, { width: widths && widths[i] })) }))
        ]
      });

    // 代码块：逐行成段，Word 里才能保留换行（同一段里 \n 会被吃掉）
    const codeParagraphs = (text) => {
      const lines = String(text == null ? '' : text).split('\n');
      return lines.map(
        (line, i) =>
          new Paragraph({
            shading: { type: ShadingType.CLEAR, fill: 'F7F8FA' },
            spacing: { before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 160 : 0, line: 240 },
            children: [new TextRun({ text: line.length ? line : ' ', font: 'Consolas', size: 17, color: '24292F' })]
          })
      );
    };

    const children = [];
    // 文档开头不再输出「API 接口文档」标题与「由 MiniPost 于…导出」副标题

    const methodColorOf = (m) =>
      ({ GET: '1A9C5B', POST: 'E08A1E', PUT: '2E6BE6', PATCH: '7A57D1', DELETE: 'D93838', HEAD: '6B7280', OPTIONS: '6B7280' }[String(m || '').toUpperCase()] || '6B7280');

    const h2 = (text) =>
      new Paragraph({
        spacing: { before: 280, after: 100 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: 'EDEDED', space: 4 } },
        children: [new TextRun({ text, bold: true, size: 23, color: '1F2328', font: 'Microsoft YaHei' })]
      });

    const h1 = (text) =>
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 360, after: 120 },
        children: [new TextRun({ text, bold: true, size: 30, color: '111827', font: 'Microsoft YaHei' })]
      });

    (model.sections || []).forEach((s, idx) => {
      // 1) 接口标题（用接口名称，没有就退回 方法 + 路径）
      children.push(h1(s.apiName || s.name));

      // 2) 方法 + 地址（等宽字体一行，方法用彩色）
      children.push(
        new Paragraph({
          spacing: { after: 160 },
          children: [
            new TextRun({ text: ' ' + String(s.method || 'GET') + ' ', bold: true, color: methodColorOf(s.method), font: 'Consolas', size: 20 }),
            new TextRun({ text: ' ' + s.url, font: 'Consolas', size: 19, color: '3F4650' })
          ]
        })
      );

      // 3) 概览表：接口名称 / 请求方法 / 请求地址 / 预期状态
      const overview = [
        ['接口名称', s.apiName || '—'],
        ['请求方法', s.method || 'GET'],
        ['请求地址', s.url]
      ];
      if (s.status) overview.push(['预期状态', s.status]);
      children.push(table(['项目', '内容'], overview, [1600, 7000]));
      children.push(new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: '' })] }));

      if (s.description) {
        children.push(h2('说明'));
        String(s.description)
          .split('\n')
          .forEach((line) => children.push(new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: line, size: 19, color: '3F4650', font: 'Microsoft YaHei' })] })));
      }
      if (s.params && s.params.length) {
        children.push(h2('请求参数'));
        children.push(
          table(
            ['参数名', '类型', '必填', '示例值', '说明'],
            s.params.map((p) => [p.name, p.type || 'string', p.required ? '是' : '否', p.example || '', p.description || '']),
            [2200, 1200, 800, 2200, 2600]
          )
        );
      }
      if (s.headers && s.headers.length) {
        children.push(h2('请求头'));
        children.push(table(['Header', '值'], s.headers.map((h) => [h.name, h.value]), [3000, 6000]));
      }
      if (s.body) {
        children.push(h2('请求体示例'));
        children.push(...codeParagraphs(s.body));
      }
      if (s.curl) {
        children.push(h2('请求示例（cURL）'));
        children.push(...codeParagraphs(s.curl));
      }
      if (s.responseFields && s.responseFields.length) {
        children.push(h2('响应字段'));
        children.push(table(['字段名称', '类型', '值'], s.responseFields.map((f) => ['　'.repeat(Math.min(f.depth || 0, 8)) + f.name, f.type || '', f.value == null ? '' : f.value]), [3000, 1400, 4600]));
      }
      // 响应示例统一放在响应字段表格之后
      if (s.response) {
        children.push(h2('响应示例' + (s.status ? '（' + s.status + '）' : '')));
        children.push(...codeParagraphs(s.response));
      }
      if (idx < (model.sections || []).length - 1) {
        children.push(
          new Paragraph({
            spacing: { before: 240 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'E5E7EB', space: 8 } },
            children: [new TextRun({ text: '' })]
          })
        );
      }
    });

    const doc = new Document({
      styles: {
        default: { document: { run: { font: 'Microsoft YaHei', size: 20 } } }
      },
      sections: [{ properties: {}, children }]
    });

    const buffer = await Packer.toBuffer(doc);
    if (process.env.MINIPOST_DOCX_OUT) {
      fs.writeFileSync(process.env.MINIPOST_DOCX_OUT, buffer);
      return { ok: true, filePath: process.env.MINIPOST_DOCX_OUT, bytes: buffer.length };
    }
    const r = await dialog.showSaveDialog(mainWindow, {
      defaultPath: defaultName || 'api-doc.docx',
      filters: [{ name: 'Word 文档', extensions: ['docx'] }]
    });
    if (r.canceled || !r.filePath) return { ok: false, canceled: true };
    fs.writeFileSync(r.filePath, buffer);
    return { ok: true, filePath: r.filePath, bytes: buffer.length };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
});

ipcMain.handle('app:openExternal', (_e, url) => {
  if (/^https?:/.test(url)) shell.openExternal(url);
  return { ok: true };
});

// 用系统默认程序打开一个本地文件（导出文档后自动打开）
ipcMain.handle('app:openPath', async (_e, filePath) => {
  try {
    if (!filePath || !fs.existsSync(filePath)) return { ok: false, error: '文件不存在' };
    const msg = await shell.openPath(filePath);
    return msg ? { ok: false, error: msg } : { ok: true, path: filePath };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e) };
  }
});

ipcMain.handle('app:dataPath', () => ({ ok: true, path: dataFile() }));

// 直接打开数据所在目录（资源管理器里选中数据文件）
ipcMain.handle('app:openDataDir', async () => {
  const f = dataFile();
  try {
    if (fs.existsSync(f)) {
      shell.showItemInFolder(f);
    } else {
      const dir = path.dirname(f);
      fs.mkdirSync(dir, { recursive: true });
      shell.openPath(dir);
    }
    return { ok: true, path: f };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e), path: f };
  }
});
