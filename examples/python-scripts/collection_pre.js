/* 集合级前置脚本（JS）：与 collection_pre.py 等效，想纯 JS 就用这个
   「集合」右键 → 脚本 → 请求前脚本 */
const traceId = env.traceId || Math.random().toString(16).slice(2, 14);

// 加请求头
request.headers['X-Collection'] = env.collectionName || 'example-collection';
request.headers['X-Trace-Id'] = traceId;

// 改查询参数：直接在 url 上拼（params 也可以，二选一）
const u = new URL(request.url);
u.searchParams.set('trace', traceId);
u.searchParams.set('_t', String(Date.now()));
request.url = u.toString();

// 写环境变量（会标「脚本」并记入变量历史）
env.traceId = traceId;

// 返回 request 即生效；return 的值会通过 prev 传给后面的脚本
return { traceId };
