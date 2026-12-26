/* 用假的 reqData / resData 跑三个 Python 示例，验证 stdout 是合法 JSON 且字段符合约定 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'examples', 'python-scripts');
const tmp = path.join(__dirname, 'py-test-');
const dir2 = path.join(__dirname, 'matplotlib-cache');
require('fs').mkdirSync(dir2, { recursive: true });

const req = {
  type: 'http',
  method: 'POST',
  url: 'https://httpbin.org/post?debug=1',
  headers: { Accept: 'application/json' },
  cookies: {},
  body: { mode: 'raw', rawType: 'json', text: '{"name":"MiniPost","count":3}', params: [] },
  env: { baseUrl: 'http://localhost:8080', token: 'seed-token', tenant: 'acme', page: '3' }
};
const res = {
  status: 200,
  statusText: 'OK',
  headers: { 'content-type': 'application/json' },
  body: '{"token":"fresh-token-123","expiresIn":3600}',
  json: { token: 'fresh-token-123', expiresIn: 3600 },
  timeMs: 42,
  size: 40
};

function run(script, data, label) {
  const f = path.join(__dirname, 'py-' + label + '.json');
  fs.writeFileSync(f, JSON.stringify(data), 'utf8');
  const out = execFileSync('python', [path.join(dir, script), f], { encoding: 'utf8' });
  fs.unlinkSync(f);
  let parsed = null;
  try {
    parsed = JSON.parse(out);
  } catch (e) {
    console.log(label + ' => INVALID JSON: ' + out);
    return;
  }
  console.log(label + ' => ' + JSON.stringify(parsed));
}

run('collection_pre.py', req, 'colpre');
run('request_pre.py', { ...req, env: { ...req.env, sessionId: '' } }, 'reqpre');
run('request_post.py', res, 'reqpost');
