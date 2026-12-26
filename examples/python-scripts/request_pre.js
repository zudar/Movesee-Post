/* 请求级前置脚本（JS）：与 request_pre.py 等效
   「请求 → 脚本 → 请求前脚本」 */
const token = env.token || '';
if (token) {
  request.headers['Authorization'] = token.indexOf(' ') > -1 ? token : 'Bearer ' + token;
}

// Cookie 用 cookies 对象设置最直观（会拼成 Cookie 头）
request.cookies = request.cookies || {};
if (!request.cookies.sid) request.cookies.sid = Math.random().toString(16).slice(2, 18);
request.cookies.lang = env.lang || 'zh-CN';

// 修改查询参数
const u = new URL(request.url);
u.searchParams.set('page', env.page || '1');
u.searchParams.set('size', '20');
request.url = u.toString();

// 改 JSON body
if (request.body && request.body.mode === 'raw' && request.body.rawType === 'json' && request.body.text) {
  try {
    const obj = JSON.parse(request.body.text);
    obj.tenant = obj.tenant || env.tenant || 'demo';
    obj.requestId = Math.random().toString(16).slice(2);
    request.body.text = JSON.stringify(obj, null, 2);
  } catch (e) {
    console.warn('body 不是合法 JSON，原样发送');
  }
}

env.sessionId = request.cookies.sid;
env.sign = String(Date.now());

return request;
