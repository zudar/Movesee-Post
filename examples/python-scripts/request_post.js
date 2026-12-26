/* 请求级后置脚本（JS）：与 request_post.py 等效
   「请求 → 脚本 → 请求后脚本」 */
env.lastStatus = String(response.status);
env.lastTimeMs = String(response.timeMs || 0);

const body = response.json || null;
const pick = (obj) => {
  if (!obj || typeof obj !== 'object') return null;
  if (typeof obj.token === 'string' && obj.token) return obj.token;
  if (typeof obj.access_token === 'string' && obj.access_token) return obj.access_token;
  return pick(obj.data) || pick(obj.result);
};

const token = pick(body);
if (token) {
  env.token = token;
  env.lastError = '';
} else if (!(response.status >= 200 && response.status < 300)) {
  env.lastError = (body && (body.message || body.error)) || 'HTTP ' + response.status;
}

// 返回值会以 prev 传给集合的后置脚本
return { status: response.status, token: token || null };
