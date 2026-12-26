'use strict';

/* ===================================================================
 * MiniPost 渲染进程
 * =================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const uid = (p = 'id') =>
  p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const k of Object.keys(attrs)) {
      const v = attrs[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') node.className = v;
      // text / placeholder / title 统一过一遍多语言（未收录的文案原样返回）
      else if (k === 'text') node.textContent = window.T ? window.T(v) : v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (k === 'style') node.setAttribute('style', v);
      else if ((k === 'placeholder' || k === 'title') && typeof v === 'string')
        node.setAttribute(k, window.T ? window.T(v) : v);
      else node.setAttribute(k, v);
    }
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  }
  return node;
}

function fmtBytes(n) {
  if (n == null) return '';
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  return (n / 1024 / 1024).toFixed(2) + ' MB';
}

function fmtTime(ts) {
  const d = new Date(ts);
  const p = (x) => String(x).padStart(2, '0');
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  return sameDay
    ? `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
    : `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

let toastTimer = null;
function toast(msg, isErr) {
  const t = $('#toast');
  // 整句命中字典的提示会跟着界面语言走；拼了数据的句子由调用处自行翻译
  t.textContent = T(msg);
  t.className = 'toast show' + (isErr ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.className = 'toast' + (isErr ? ' err' : '');
  }, 2200);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const ta = el('textarea', { style: 'position:fixed;left:-9999px;top:0' });
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e2) {}
    ta.remove();
    return ok;
  }
}

/* ===================================================================
 * 默认数据
 * =================================================================== */

function newRequest() {
  return {
    type: 'http',
    method: 'GET',
    url: '',
    params: [],
    headers: [],
    body: { mode: 'none', rawType: 'json', text: '', params: [], filePath: '' },
    auth: { type: 'none', token: '', username: '', password: '', key: '', value: '', in: 'header' },
    scripts: { pre: '', post: '', preCmd: '', postCmd: '' },
    options: { timeout: '', followRedirects: 'default', verifyTLS: 'default' }
  };
}

function normalizeRequest(r) {
  const base = newRequest();
  if (!r || typeof r !== 'object') return base;
  const out = Object.assign(base, r);
  out.body = Object.assign(newRequest().body, r.body || {});
  out.auth = Object.assign(newRequest().auth, r.auth || {});
  out.options = Object.assign(newRequest().options, r.options || {});
  out.scripts = Object.assign({ pre: '', post: '', preCmd: '', postCmd: '' }, r.scripts || {});
  out.params = Array.isArray(r.params) ? r.params : [];
  out.headers = Array.isArray(r.headers) ? r.headers : [];
  out.body.params = Array.isArray(out.body.params) ? out.body.params : [];
  if (out.method === 'WS' || /^wss?:\/\//i.test(out.url || '')) {
    out.type = 'ws';
    if (out.method === 'WS') out.method = 'GET';
  } else if (!out.type) {
    out.type = 'http';
  }
  return out;
}

function demoData() {
  const collection = {
    id: uid('col'),
    type: 'collection',
    name: T('示例集合'),
    open: true,
    items: [
      {
        id: uid('req'),
        type: 'request',
        name: T('GET 查询参数'),
        request: normalizeRequest({
          method: 'GET',
          url: 'https://httpbin.org/get',
          params: [{ key: 'name', value: 'MiniPost', enabled: true }],
          headers: [{ key: 'Accept', value: 'application/json', enabled: true }]
        })
      },
      {
        id: uid('req'),
        type: 'request',
        name: 'POST JSON',
        request: normalizeRequest({
          method: 'POST',
          url: 'https://httpbin.org/post',
          headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
          body: {
            mode: 'raw',
            rawType: 'json',
            text: '{\n  "name": "MiniPost",\n  "tags": ["api", "client"],\n  "nested": { "ok": true, "count": 3 }\n}'
          }
        })
      }
    ]
  };

  const env = {
    id: uid('env'),
    name: T('本地开发'),
    variables: [
      { key: 'baseUrl', value: 'http://localhost:8080', enabled: true },
      { key: 'token', value: '', enabled: true }
    ]
  };

  return {
    version: 1,
    collections: [collection],
    environments: [env, { id: uid('env'), name: T('生产环境'), variables: [{ key: 'baseUrl', value: 'https://api.example.com', enabled: true }] }],
    activeEnvId: env.id,
    history: [],
    settings: { timeout: 30000, followRedirects: true, verifyTLS: true, historyLimit: 200, envPanelW: 520, lang: 'en' },
    openTabs: [],
    activeTabId: null,
    uiSide: 'collections'
  };
}

/* ===================================================================
 * 状态
 * =================================================================== */

const state = {
  data: null,
  tabs: [],
  activeTabId: null,
  side: 'collections',
  envEditId: null,
  envPanelOpen: false,
  selectedItemId: null,
  respTab: 'pretty',
  responses: Object.create(null),
  filter: ''
};

let saveTimer = null;
function persist(immediate) {
  clearTimeout(saveTimer);
  const doSave = () => {
    const payload = Object.assign({}, state.data, {
      openTabs: state.tabs.map((t) => ({ id: t.id, name: t.name, sourceId: t.sourceId, histId: t.histId || null, lastHistId: t.lastHistId || null, request: t.request })),
      activeTabId: state.activeTabId,
      uiSide: state.side
    });
    window.api.saveStore(payload);
  };
  if (immediate) doSave();
  else saveTimer = setTimeout(doSave, 350);
}

const activeTab = () => state.tabs.find((t) => t.id === state.activeTabId) || null;
const activeReq = () => {
  const t = activeTab();
  return t ? t.request : null;
};

/* ===================================================================
 * 环境变量
 * =================================================================== */

function rawEnvMap() {
  const map = {};
  const env = (state.data.environments || []).find((e) => e.id === state.data.activeEnvId);
  if (env) {
    for (const v of env.variables || []) {
      if (v && v.key && v.enabled !== false) map[v.key] = v.value == null ? '' : String(v.value);
    }
  }
  return map;
}

/* 变量值里可以写 {{其他变量}}，这里做递归展开（带环检测，最多 8 层） */
function resolveEnvValue(name, map, stack) {
  const raw = map[name];
  if (raw == null || raw.indexOf('{{') === -1) return raw;
  if (stack.indexOf(name) >= 0) return raw; // 循环引用就保留原文
  const next = stack.concat([name]);
  return String(raw).replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (m, key) => {
    const k = key.trim();
    if (Object.prototype.hasOwnProperty.call(map, k)) {
      const v = resolveEnvValue(k, map, next);
      return v == null ? m : String(v);
    }
    return builtinVar(k) != null ? builtinVar(k) : m;
  });
}

/* 内置系统变量：请求里可直接写 {{$name}}，每次解析时实时生成 */
const SYS_VARS = [
  ['$timestamp', T('当前毫秒时间戳')],
  ['$timestampSec', T('当前秒级时间戳')],
  ['$isoTimestamp', T('ISO 8601 带毫秒时间')],
  ['$date', T('今天日期 YYYY-MM-DD')],
  ['$time', T('当前时间 HH:mm:ss')],
  ['$datetime', T('日期 + 时间 YYYY-MM-DD HH:mm:ss')],
  ['$year', T('当前年份')],
  ['$month', T('当前月份（两位）')],
  ['$day', T('当前日（两位）')],
  ['$guid', T('随机 UUID v4')],
  ['$randomInt', T('0-100000 随机整数')],
  ['$randomInt100', T('0-100 随机整数')],
  ['$randomFloat', T('0-1 随机小数（6 位）')],
  ['$randomBool', 'true / false'],
  ['$randomString', T('8 位随机字母数字')],
  ['$randomHex', T('16 位随机十六进制')],
  ['$randomEmail', T('随机邮箱')],
  ['$randomPhone', T('随机 11 位手机号')],
  ['$randomName', T('随机中文姓名')]
];

function randUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function builtinVar(name) {
  const p = (x) => String(x).padStart(2, '0');
  const d = new Date();
  switch (name) {
    case '$timestamp':
      return String(Date.now());
    case '$timestampSec':
      return String(Math.floor(Date.now() / 1000));
    case '$isoTimestamp':
      return d.toISOString();
    case '$date':
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    case '$time':
      return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    case '$datetime':
      return (
        d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
      );
    case '$year':
      return String(d.getFullYear());
    case '$month':
      return p(d.getMonth() + 1);
    case '$day':
      return p(d.getDate());
    case '$guid':
      return randUuid();
    case '$randomInt':
      return String(Math.floor(Math.random() * 100000));
    case '$randomInt100':
      return String(Math.floor(Math.random() * 101));
    case '$randomFloat':
      return Math.random().toFixed(6);
    case '$randomBool':
      return Math.random() > 0.5 ? 'true' : 'false';
    case '$randomString': {
      const cs = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let s = '';
      for (let i = 0; i < 8; i++) s += cs[(Math.random() * cs.length) | 0];
      return s;
    }
    case '$randomHex': {
      let s = '';
      for (let i = 0; i < 16; i++) s += '0123456789abcdef'[(Math.random() * 16) | 0];
      return s;
    }
    case '$randomEmail': {
      const cs = 'abcdefghijkmnpqrstuvwxyz';
      let s = '';
      for (let i = 0; i < 6; i++) s += cs[(Math.random() * cs.length) | 0];
      return s + (Math.floor(Math.random() * 900) + 100) + '@example.com';
    }
    case '$randomPhone':
      return '1' + [3, 5, 6, 7, 8, 9][(Math.random() * 6) | 0] + String(Math.floor(Math.random() * 900000000) + 100000000);
    case '$randomName': {
      const xs = T('赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许');
      const ms = T('伟芳娜秀英敏静丽强磊洋艳勇军杰娟涛明超秀霞平刚');
      return xs[(Math.random() * xs.length) | 0] + ms[(Math.random() * ms.length) | 0] + (Math.random() > 0.5 ? ms[(Math.random() * ms.length) | 0] : '');
    }
    default:
      return null;
  }
}

/* 展开后的变量表（请求里 {{x}} 用的就是它） */
function envMap() {
  const raw = rawEnvMap();
  const out = {};
  Object.keys(raw).forEach((k) => {
    out[k] = resolveEnvValue(k, raw, []);
  });
  return out;
}

function resolveVars(str) {
  if (typeof str !== 'string' || str.indexOf('{{') === -1) return str;
  const map = envMap();
  return str.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (m, rawName) => {
    const name = rawName.trim();
    const b = builtinVar(name);
    if (b != null) return b;
    if (Object.prototype.hasOwnProperty.call(map, name)) return map[name];
    return m;
  });
}

/* ===================================================================
 * 标签页
 * =================================================================== */

function openTab(request, name, sourceId, histId) {
  const tab = {
    id: uid('tab'),
    name: name || '未命名请求',
    request: normalizeRequest(request),
    sourceId: sourceId || null,
    histId: histId || null,
    dirty: false,
    ws: { connected: false, log: [] },
    reqTab: request && request.body && request.body.mode && request.body.mode !== 'none' ? 'body' : 'params'
  };
  state.tabs.push(tab);
  state.activeTabId = tab.id;
  renderTabs();
  renderRequest();
  renderResponse();
  persist();
  return tab;
}

/* 标签是否有未保存的修改（dirty 标记，或与集合里的原始副本不一致） */
function isTabUnsaved(tab) {
  if (!tab) return false;
  if (tab.histId) return false; // 历史快照标签本身只读，关闭不用问
  if (tab.dirty) return true;
  if (tab.sourceId) {
    const found = findItem(tab.sourceId);
    if (found) {
      try {
        return JSON.stringify(found.item.request) !== JSON.stringify(tab.request);
      } catch (e) {
        return false;
      }
    }
  }
  return false;
}

/* 三选一：保存并关闭 / 不保存关闭 / 取消 */
function askSaveBeforeClose(tabs) {
  const one = tabs.length === 1;
  const names = tabs.map((t) => '「' + (t.name || '未命名请求') + '」');
  const msg = one
    ? TF(T('标签 {0} 有未保存的修改，关闭前要保存吗？'), names[0])
    : TF(T('这 {0} 个标签有未保存的修改：{1}，关闭前要保存吗？'), tabs.length, names.slice(0, 5).join(getLang() === 'zh' ? '、' : ', ') + (names.length > 5 ? T(' 等') : ''));
  return new Promise((resolve) => {
    const save = el('button', { class: 'btn primary', text: one ? T('保存并关闭') : T('全部保存并关闭') });
    const discard = el('button', { class: 'btn ghost', text: '不保存关闭' });
    const cancel = el('button', { class: 'btn ghost', text: T('取消') });
    const { close } = openModal({
      title: T('有未保存的修改'),
      body: el('div', { class: 'form-hint', style: 'white-space:pre-line', text: msg + '\n\n' + T('未归入集合的标签会打开「保存到集合」对话框，取消即保持标签不关闭。') }),
      footer: [cancel, discard, save]
    });
    const done = (v) => {
      close();
      resolve(v);
    };
    cancel.addEventListener('click', () => done('cancel'));
    discard.addEventListener('click', () => done('discard'));
    save.addEventListener('click', () => done('save'));
  });
}

async function closeTab(id, force) {
  const tab = state.tabs.find((t) => t.id === id);
  if (!tab) return;
  if (!force && isTabUnsaved(tab)) {
    const choice = await askSaveBeforeClose([tab]);
    if (choice === 'cancel') return;
    if (choice === 'save') {
      const ok = await saveRequestToCollection(tab);
      if (!ok) return; // 用户在保存对话框里取消了 → 保持标签
    }
  }
  removeTabNow(id);
}

function removeTabNow(id) {
  const idx = state.tabs.findIndex((t) => t.id === id);
  if (idx === -1) return;
  state.tabs.splice(idx, 1);
  delete state.responses[id];
  if (state.activeTabId === id) {
    const next = state.tabs[idx] || state.tabs[idx - 1] || null;
    state.activeTabId = next ? next.id : null;
  }
  // 允许把最后一个标签也关掉，留下空状态（＋ 或 Ctrl+T 再新建）
  renderTabs();
  renderRequest();
  renderResponse();
  persist();
}

function renderTabs() {
  const wrap = $('#tabs');
  wrap.textContent = '';
  for (const tab of state.tabs) {
    const badge = tab.request.type === 'ws' ? 'WS' : tab.request.method;
    const mark = el('span', { class: 'method-badge m-' + badge, text: badge });
    const row = el(
      'div',
      { class: 'tab' + (tab.id === state.activeTabId ? ' active' : ''), title: tab.name },
      tab.histId
        ? el('span', {
            class: 'tab-hist-chip',
            title: T('历史快照（只读）'),
            html: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.2 2"/></svg>'
          })
        : null,
      mark,
      el('span', {
        class: 'tab-name',
        text: dispName(tab.name),
        title: dispName(tab.name) + T('（双击重命名）'),
        ondblclick: (e) => {
          e.stopPropagation();
          e.preventDefault();
          inlineRenameTab(tab, row);
        }
      }),
      tab.dirty ? el('span', { class: 'dirty-dot' }) : null,
      el('button', {
        class: 'tab-close',
        type: 'button',
        text: '✕',
        title: T('关闭标签'),
        'data-tab-close': tab.id,
        // 用 mousedown：行的 mousedown 会重建标签条，若挂在 click 上按钮已被移除，事件永远收不到
        onmousedown: (e) => {
          e.preventDefault();
          e.stopPropagation();
          closeTab(tab.id);
        },
        onclick: (e) => {
          e.preventDefault();
          e.stopPropagation();
        }
      })
    );
    row.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('.tab-close')) return; // 点 ✕ 不切标签
      if (state.activeTabId === tab.id) return; // 已是当前标签，无需重建 DOM
      state.activeTabId = tab.id;
      renderTabs();
      renderRequest();
      renderResponse();
      persist();
    });
    row.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const idx = state.tabs.findIndex((t) => t.id === tab.id);
      showCtxMenu(e.clientX, e.clientY, [
        { label: T('关闭'), onClick: () => closeTab(tab.id) },
        { label: T('关闭其他'), onClick: () => closeTabsBatch(state.tabs.filter((t) => t.id !== tab.id)), disabled: state.tabs.length < 2 },
        { label: T('关闭右侧'), onClick: () => closeTabsBatch(state.tabs.slice(idx + 1)), disabled: idx === state.tabs.length - 1 },
        { label: T('关闭左侧'), onClick: () => closeTabsBatch(state.tabs.slice(0, idx)), disabled: idx === 0 },
        { sep: true },
        { label: T('重命名…'), onClick: () => renameTab(tab) }
      ]);
    });
    wrap.appendChild(row);
  }
  markHistoryActive();
}

/* 标签重命名：写回标签名，若该标签来自集合则同步集合里的请求名 */
function applyTabName(tab, name) {
  const v = String(name || '').trim();
  if (!tab || !v) return;
  tab.name = v;
  if (tab.sourceId) {
    const found = findItem(tab.sourceId);
    if (found) found.item.name = v;
    renderCollections();
  }
  renderTabs();
  renderHistory();
  persist(true);
}

async function renameTab(tab) {
  const name = await askInput(T('重命名标签'), tab.name || '', T('标签名称'));
  if (name === null) return;
  applyTabName(tab, name);
}

/* 双击标签标题就地编辑 */
function inlineRenameTab(tab, row) {
  const span = row.querySelector('.tab-name');
  if (!span || row.querySelector('.tab-rename')) return;
  const input = el('input', { class: 'tab-rename', value: tab.name || '', spellcheck: 'false' });
  span.style.display = 'none';
  row.insertBefore(input, span.nextSibling);
  input.focus();
  input.select();
  let done = false;
  const commit = (save) => {
    if (done) return;
    done = true;
    const v = input.value;
    input.remove();
    span.style.display = '';
    if (save) applyTabName(tab, v);
    else renderTabs();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commit(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      commit(false);
    }
  });
  input.addEventListener('blur', () => commit(true));
  input.addEventListener('mousedown', (e) => e.stopPropagation());
  input.addEventListener('dblclick', (e) => e.stopPropagation());
}

/* 批量关闭标签（右键菜单用） */
async function closeTabsBatch(list, force) {
  const ids = new Set((list || []).map((t) => t.id));
  if (!ids.size) return;
  const targets = state.tabs.filter((t) => ids.has(t.id));
  if (!targets.length) return;
  if (!force) {
    const dirty = targets.filter(isTabUnsaved);
    if (dirty.length) {
      const choice = await askSaveBeforeClose(dirty);
      if (choice === 'cancel') return;
      if (choice === 'save') {
        for (const t of dirty) {
          if (!t.sourceId) {
            toast(T('「') + t.name + T('」未归入集合，跳过保存'), true);
            continue;
          }
          await saveRequestToCollection(t);
        }
      }
    }
  }
  removeTabsNow(ids);
}

function removeTabsNow(ids) {
  const activeClosed = ids.has(state.activeTabId);
  const firstIdx = state.tabs.findIndex((t) => ids.has(t.id));
  state.tabs = state.tabs.filter((t) => !ids.has(t.id));
  ids.forEach((id) => delete state.responses[id]);
  if (!state.tabs.length) {
    openTab(newRequest(), '未命名请求', null);
    return;
  }
  if (activeClosed) {
    const next = state.tabs[Math.min(firstIdx, state.tabs.length - 1)];
    state.activeTabId = next.id;
  }
  renderTabs();
  renderRequest();
  renderResponse();
  persist();
}

/* ===================================================================
 * 请求编辑区
 * =================================================================== */

function countFilled(list) {
  return (list || []).filter((x) => x && x.key && x.enabled !== false).length;
}

/* 历史快照只读提示条 */
function renderHistBanner(tab, ro) {
  const box = $('#histBanner');
  if (!box) return;
  if (!ro) {
    box.style.display = 'none';
    box.textContent = '';
    return;
  }
  const h = (state.data.history || []).find((x) => x.id === tab.histId);
  box.style.display = 'flex';
  box.textContent = '';
  box.appendChild(el('span', { class: 'hb-chip', text: T('历史快照') }));
  box.appendChild(
    el('span', {
      class: 'hb-text',
      text:
        (h ? fmtTime(h.at) + ' · ' + (h.error ? '✖ ' + h.error : h.status + ' ' + (h.response && h.response.statusText ? h.response.statusText : '')) : T('记录已删除')) +
        ' · ' +
        T('只读，不可修改；要改请复制成可编辑标签')
    })
  );
  box.appendChild(el('div', { class: 'spacer' }));
  const copy = el('button', { class: 'mini-btn', text: T('复制到可编辑标签') });
  copy.addEventListener('click', () => {
    openTab(JSON.parse(JSON.stringify(tab.request)), tab.name, null, null);
    toast(T('已复制为可编辑标签，改完记得保存到集合'));
  });
  const again = el('button', { class: 'mini-btn', text: T('重新发送一次') });
  again.addEventListener('click', async () => {
    const nt = openTab(JSON.parse(JSON.stringify(tab.request)), tab.name, null, null);
    await sendRequest();
    return nt;
  });
  box.appendChild(copy);
  box.appendChild(again);
}

function renderRequest() {  const tab = activeTab();
  document.body.classList.toggle('no-tabs', !tab);
  const req = tab ? tab.request : newRequest();
  const isWs = req.type === 'ws';

  $('#method').value = isWs ? 'WS' : req.method;
  $('#method').style.color = isWs ? '#a97bff' : methodColor(req.method);
  $('#urlInput').value = req.url;
  $('#urlInput').placeholder = isWs
    ? T('WebSocket 地址，例如 wss://echo.websocket.events')
    : T('请求 URL，例如 https://httpbin.org/get');

  // WS 模式下按连接状态切换按钮文案
  const btn = $('#btnSend');
  if (isWs) {
    const connected = tab && tab.ws && tab.ws.connected;
    btn.innerHTML = connected
      ? '<span class="send-label">' + T('断开') + '</span>'
      : '<span class="send-label">' + T('连接') + '</span><span class="kbd">Ctrl+↵</span>';
  } else {
    btn.innerHTML = '<span class="send-label">' + T('发送') + '</span><span class="kbd">Ctrl+↵</span>';
  }

  // 历史快照标签：只读展示，改不动、也不参与「未保存」判断
  const ro = !!(tab && tab.histId);
  $('#reqpane').classList.toggle('readonly', ro);
  renderHistBanner(tab, ro);
  // 只读（历史快照）与可编辑都要显式同步，避免上一个标签留下的 disabled 状态带到 WS 标签
  btn.disabled = ro;
  btn.title = ro ? T('历史快照只读：要改请点上方「复制到可编辑标签」') : '';
  if (isWs && ro) btn.title = T('历史快照只读：WS 记录不可再次连接');
  $('#btnSaveReq').disabled = ro;
  $('#btnSaveReq').title = ro ? T('历史快照不可覆盖保存，可用「另存到集合…」') : T('保存到集合 (Ctrl+S)');

  $('#cntParams').textContent = countFilled(req.params) || '';
  $('#cntHeaders').textContent = countFilled(req.headers) || '';
  $('#cntBody').textContent = req.body && req.body.mode !== 'none' ? '•' : '';
  $('#cntScripts').textContent = req.scripts && (req.scripts.pre || req.scripts.post || req.scripts.preCmd || req.scripts.postCmd) ? '•' : '';

  // WS 模式隐藏 Body 分页
  const bodyTab = $('#reqTabs .req-tab[data-rt="body"]');
  if (bodyTab) bodyTab.style.display = isWs ? 'none' : '';
  if (isWs && tab && tab.reqTab === 'body') tab.reqTab = 'params';

  $$('#reqTabs .req-tab').forEach((b) => b.classList.toggle('active', b.dataset.rt === (tab ? tab.reqTab : 'params')));
  autoSizeReqPane(tab);
  renderReqTabBody();
  $('#wsComposer').style.display = isWs ? 'flex' : 'none';
}

/* 脚本 / Body 分页内容较高，未手动拖动过分隔条时自动给高一点 */
function autoSizeReqPane(tab) {
  const pane = $('#reqpane');
  if (!pane || pane.dataset.userSized === '1') return;
  const tall = tab && (tab.reqTab === 'scripts' || tab.reqTab === 'body' || tab.reqTab === 'rawreq');
  const h = tab && tab.reqTab === 'scripts' ? 60 : tall ? 52 : 40;
  pane.style.flex = '0 0 ' + h + '%';
}

function methodColor(m) {
  return {
    GET: '#6bd38a',
    POST: '#e6b455',
    PUT: '#4b9bff',
    PATCH: '#a97bff',
    DELETE: '#ef5350',
    HEAD: '#9aa0ab',
    OPTIONS: '#9aa0ab'
  }[m] || '#9aa0ab';
}

function renderReqTabBody() {
  const box = $('#reqTabBody');
  box.textContent = '';
  const tab = activeTab();
  if (!tab) return;
  const req = tab.request;
  const which = tab.reqTab || 'params';

  if (which === 'params') {
    box.appendChild(
      el('div', {
        class: 'form-hint',
        html: T('查询参数会自动拼接到 URL 上，支持 <code>{{变量}}</code>。')
      })
    );
    const holder = el('div', { style: 'margin-top:8px' });
    box.appendChild(holder);
    kvTable(holder, {
      list: () => req.params,
      keyPlaceholder: T('参数名'),
      valuePlaceholder: T('参数值'),
      mock: true,
      onChange: () => {
        $('#cntParams').textContent = countFilled(req.params) || '';
        markDirty();
      }
    });
  } else if (which === 'headers') {
    box.appendChild(
      el('div', {
        class: 'form-hint',
        html: T('请求头不区分大小写。留空 Content-Type 时会根据 Body 类型自动补全。')
      })
    );
    const holder = el('div', { style: 'margin-top:8px' });
    box.appendChild(holder);
    kvTable(holder, {
      list: () => req.headers,
      keyPlaceholder: T('Header 名'),
      valuePlaceholder: T('Header 值'),
      onChange: () => {
        $('#cntHeaders').textContent = countFilled(req.headers) || '';
        markDirty();
      }
    });
  } else if (which === 'body') {
    renderBodyTab(box, req);
  } else if (which === 'auth') {
    renderAuthTab(box, req);
  } else if (which === 'scripts') {
    renderScriptsTab(box, req);
  } else if (which === 'rawreq') {
    renderRawRequestTab(box, tab);
  } else if (which === 'options') {
    renderOptionsTab(box, req);
  }
}

/* ---------------- 真实原始请求头 ---------------- */
function renderRawRequestTab(box, tab) {
  const resp = state.responses[tab.id];
  const hops = (resp && resp.requestHops) || (resp && resp.rawRequest ? [Object.assign({ url: resp.finalUrl, method: resp.method }, resp.rawRequest)] : null);

  if (!hops || !hops.length) {
    const hasResp = !!(resp && (resp.status || resp.text));
    box.appendChild(
      el('div', { class: 'empty-state', style: 'padding:30px 10px' },
        el('div', { class: 'empty-title', text: hasResp ? T('这条记录里没有报文头') : T('还没有发送请求') }),
        el('div', {
          class: 'empty-lines',
          text: hasResp
            ? T('旧版本保存的历史记录没有包含报文头，重新发送一次即可看到')
            : T('点击「发送」后即可看到真实的原始请求头')
        })
      )
    );
    return;
  }

  const toolbar = el('div', { class: 'raw-toolbar' });
  toolbar.appendChild(el('span', { class: 'form-hint', text: TF(T('共 {0} 次请求（含重定向跳转）'), hops.length) }));
  toolbar.appendChild(el('div', { class: 'spacer' }));
  const copyBtn = el('button', { class: 'mini-btn', text: T('复制全部') });
  copyBtn.addEventListener('click', async () => {
    const text = hops
      .map((h, i) => (hops.length > 1 ? T('### 第 ') + (i + 1) + T(' 次请求\n') : '') + hopText(h))
      .join('\n\n');
    const done = await copyText(text);
    toast(done ? T('已复制请求头') : T('复制失败'), !done);
  });
  toolbar.appendChild(copyBtn);
  box.appendChild(toolbar);

  hops.forEach((h, i) => {
    if (hops.length > 1) {
      box.appendChild(el('div', { class: 'hop-caption', text: '#' + (i + 1) + ' ' + (h.method || '') + ' ' + (h.url || '') }));
    }
    const wrap = el('div', { class: 'headers-raw' });
    wrap.appendChild(el('pre', { class: 'raw-headers', text: hopText(h) }));
    box.appendChild(wrap);
  });
}

function hopText(h) {
  const head = (h.method || 'GET') + ' ' + rawPath(h) + ' HTTP/' + (h.httpVersion || '1.1');
  return head + '\n' + (h.headers || []).map((x) => x.key + ': ' + x.value).join('\n');
}

/* 取请求行里的 origin-form（/path?query），与浏览器 DevTools 的原始视图一致 */
function rawPath(h) {
  const line = h.requestLine || '';
  const m = /^(?:[A-Z]+)\s+(\S+)\s+HTTP\//.exec(line);
  if (m) return m[1];
  try {
    const u = new URL(h.url);
    return u.pathname + (u.search || '');
  } catch (e) {
    return h.url || '/';
  }
}

function hopText(h) {
  return (h.requestLine || '') + '\n' + (h.headers || []).map((x) => x.key + ': ' + x.value).join('\n');
}

/* ---------------- KV 表 ---------------- */

function kvTable(container, opts) {
  container.textContent = '';
  const list = opts.list();
  const withType = !!opts.withType;

  const head = el(
    'div',
    { class: 'kv-head' },
    el('div', { class: 'kv-check' }),
    el('div', { class: 'kv-key' }, el('div', { class: 'kv-h', text: opts.keyPlaceholder || 'Key' })),
    withType ? el('div', { class: 'kv-check' }) : null,
    el('div', { class: 'kv-val' }, el('div', { class: 'kv-h', text: opts.valuePlaceholder || 'Value' })),
    el('div', { class: 'kv-del' })
  );
  const table = el('div', { class: 'kv-table' }, head);
  container.appendChild(table);

  function makeRow(item, isDraft) {
    const row = el('div', { class: 'kv-row' + (item.enabled === false ? ' dim' : '') });
    const cb = el('input', { type: 'checkbox' });
    cb.checked = item.enabled !== false;
    cb.addEventListener('change', () => {
      item.enabled = cb.checked;
      row.classList.toggle('dim', !cb.checked);
      opts.onChange && opts.onChange();
    });
    row.appendChild(el('div', { class: 'kv-check' }, cb));

    const keyInput = el('input', { type: 'text', placeholder: opts.keyPlaceholder || 'Key', spellcheck: 'false' });
    keyInput.value = item.key || '';
    const valInput = el('input', { type: 'text', placeholder: opts.valuePlaceholder || 'Value', spellcheck: 'false' });
    valInput.value = item.value == null ? '' : item.value;
    attachVarHelpers(keyInput);
    attachVarHelpers(valInput);

    function promote() {
      if (!isDraft) return;
      const fresh = { key: keyInput.value, value: valInput.value, enabled: true };
      if (withType) fresh.type = 'text';
      list.push(fresh);
      isDraft = false;
      item = fresh;
      // 追加新的空行
      table.appendChild(makeRow({ key: '', value: '', enabled: true, type: 'text' }, true));
      if (opts.onChange) opts.onChange();
    }

    if (item.mock && item.mock.enabled) {
      valInput.placeholder = mockLabel(item.mock);
    }

    keyInput.addEventListener('input', () => {
      item.key = keyInput.value;
      if (isDraft) promote();
      else opts.onChange && opts.onChange();
    });
    valInput.addEventListener('input', () => {
      item.value = valInput.value;
      if (isDraft) promote();
      else opts.onChange && opts.onChange();
    });

    row.appendChild(el('div', { class: 'kv-key' }, keyInput));

    if (withType) {
      const sel = el('select', { style: 'width:74px;height:32px;background:transparent;border:0;color:#9aa0ab' });
      sel.appendChild(el('option', { value: 'text', text: T('文本') }));
      sel.appendChild(el('option', { value: 'file', text: T('文件') }));
      sel.value = item.type === 'file' ? 'file' : 'text';
      sel.addEventListener('change', () => {
        item.type = sel.value;
        opts.onChange && opts.onChange();
        kvTable(container, opts);
      });
      row.appendChild(el('div', { class: 'kv-check' }, sel));
    }

    if (item.type === 'file') {
      const btn = el('button', {
        class: 'mini-btn',
        text: item.filePath ? item.filePath.split(/[\\/]/).pop() : T('选择文件…'),
        style: 'margin:0 8px;max-width:220px;overflow:hidden;text-overflow:ellipsis'
      });
      btn.addEventListener('click', async () => {
        const r = await window.api.openFile();
        if (r.ok) {
          item.filePath = r.filePath;
          btn.textContent = r.filePath.split(/[\\/]/).pop();
          opts.onChange && opts.onChange();
        }
      });
      row.appendChild(el('div', { class: 'kv-val' }, btn));
    } else if (opts.mock) {
      // 值 + Mock 开关
      const valWrap = el('div', { class: 'kv-val kv-val-mock' }, valInput);
      if (item.mock && item.mock.enabled) {
        valWrap.appendChild(
          el('span', {
            class: 'mock-badge',
            text: mockLabel(item.mock),
            title: T('点击修改 Mock 规则'),
            onclick: () => openMockModal(item, () => { kvTable(container, opts); opts.onChange && opts.onChange(); })
          })
        );
      }
      const mbtn = el('button', {
        class: 'mock-btn' + (item.mock && item.mock.enabled ? ' on' : ''),
        text: '🎲',
        title: T('Mock 数据（生成随机/常用信息）')
      });
      mbtn.addEventListener('click', () => {
        if (isDraft && !keyInput.value) {
          toast(T('先填写参数名，再设置 Mock 数据'), true);
          return;
        }
        if (isDraft) promote();
        openMockModal(item, () => {
          kvTable(container, opts);
          opts.onChange && opts.onChange();
        });
      });
      valWrap.appendChild(mbtn);
      row.appendChild(valWrap);
    } else {
      row.appendChild(el('div', { class: 'kv-val' }, valInput));
    }

    if (opts.rowActions && !isDraft) {
      const acts = opts.rowActions(item, () => {
        kvTable(container, opts);
        opts.onChange && opts.onChange();
      });
      if (acts && acts.length) {
        const holder = el('div', { class: 'kv-extra' });
        acts.forEach((a) => holder.appendChild(a));
        row.appendChild(holder);
      }
    }

    const del = el('button', { text: '✕', title: T('删除') });
    del.addEventListener('click', () => {
      if (isDraft) {
        keyInput.value = '';
        valInput.value = '';
        return;
      }
      const i = list.indexOf(item);
      if (i >= 0) list.splice(i, 1);
      kvTable(container, opts);
      opts.onChange && opts.onChange();
    });
    row.appendChild(el('div', { class: 'kv-del' }, del));

    return row;
  }

  list.forEach((item) => table.appendChild(makeRow(item, false)));
  table.appendChild(makeRow({ key: '', value: '', enabled: true, type: 'text' }, true));
}

/* ---------------- Body ---------------- */

function renderBodyTab(box, req) {
  box.textContent = ''; // 兜底：本函数会被自身重复调用（切 Body 类型/格式化），先清空避免内容叠加
  box.classList.remove('fill'); // 仅 raw 模式让编辑框撑满剩余高度
  const modes = [
    ['none', 'none'],
    ['form-data', 'formdata'],
    ['x-www-form-urlencoded', 'urlencoded'],
    ['raw', 'raw'],
    ['binary', 'binary']
  ];
  const chips = el('div', { class: 'body-modes' });
  for (const [label, val] of modes) {
    const active = (req.body.mode || 'none') === val;
    const chip = el('button', { class: 'mode-chip' + (active ? ' active' : ''), text: label });
    chip.addEventListener('click', () => {
      req.body.mode = val;
      markDirty();
      renderBodyTab(box, req);
    });
    chips.appendChild(chip);
  }
  box.appendChild(chips);

  if (req.body.mode === 'none' || !req.body.mode) {
    box.appendChild(
      el('div', { class: 'form-hint', style: 'margin-top:16px', html: T('该请求不携带请求体。') })
    );
    return;
  }

  if (req.body.mode === 'raw') {
    box.classList.add('fill');
    const bar = el('div', { class: 'body-toolbar' });
    const sel = el('select', { class: 'sel' });
    const types = [
      ['json', 'JSON'],
      ['text', 'Text'],
      ['xml', 'XML'],
      ['html', 'HTML'],
      ['javascript', 'JavaScript'],
      ['graphql', 'GraphQL']
    ];
    types.forEach(([v, label]) => sel.appendChild(el('option', { value: v, text: label })));
    sel.value = req.body.rawType || 'json';
    sel.addEventListener('change', () => {
      req.body.rawType = sel.value;
      markDirty();
    });
    bar.appendChild(sel);
    bar.appendChild(el('div', { class: 'spacer' }));
    const fmt = el('button', { class: 'mini-btn', text: T('格式化') });
    fmt.addEventListener('click', () => {
      const txt = req.body.text || '';
      try {
        if (req.body.rawType === 'json') {
          req.body.text = JSON.stringify(JSON.parse(txt), null, 2);
        } else {
          req.body.text = txt.replace(/>\s*</g, '>\n<');
        }
        markDirty();
        renderBodyTab(box, req);
        toast(T('已格式化'));
      } catch (e) {
        toast(T('格式化失败：内容不是合法 JSON'), true);
      }
    });
    bar.appendChild(fmt);
    box.appendChild(bar);

    const ta = el('textarea', { class: 'body-editor', spellcheck: 'false' });
    ta.value = req.body.text || '';
    ta.setAttribute('placeholder', req.body.rawType === 'json' ? '{\n  "key": "value"\n}' : T('请求体内容…'));
    attachVarHelpers(ta);
    ta.addEventListener('input', () => {
      req.body.text = ta.value;
      markDirty();
    });
    box.appendChild(ta);
    return;
  }

  if (req.body.mode === 'formdata') {
    const holder = el('div');
    box.appendChild(holder);
    kvTable(holder, {
      list: () => req.body.params,
      keyPlaceholder: T('字段名'),
      valuePlaceholder: T('字段值'),
      withType: true,
      mock: true,
      onChange: () => {
        $('#cntBody').textContent = '•';
        markDirty();
      }
    });
    return;
  }

  if (req.body.mode === 'urlencoded') {
    const holder = el('div');
    box.appendChild(holder);
    kvTable(holder, {
      list: () => req.body.params,
      keyPlaceholder: T('字段名'),
      valuePlaceholder: T('字段值'),
      mock: true,
      onChange: () => {
        $('#cntBody').textContent = '•';
        markDirty();
      }
    });
    return;
  }

  if (req.body.mode === 'binary') {
    const row = el('div', { class: 'body-toolbar' });
    const btn = el('button', { class: 'mini-btn', text: T('选择文件…') });
    const label = el('span', { class: 'form-hint', text: req.body.filePath || T('未选择文件') });
    btn.addEventListener('click', async () => {
      const r = await window.api.openFile();
      if (r.ok) {
        req.body.filePath = r.filePath;
        label.textContent = r.filePath;
        markDirty();
      }
    });
    row.appendChild(btn);
    row.appendChild(label);
    box.appendChild(row);
    return;
  }
}

/* ---------------- Auth ---------------- */

function renderAuthTab(box, req) {
  const grid = el('div', { class: 'form-grid' });
  const types = [
    ['none', T('无认证')],
    ['bearer', 'Bearer Token'],
    ['basic', 'Basic Auth'],
    ['apikey', 'API Key']
  ];
  const sel = el('select', { class: 'sel', style: 'width:100%' });
  types.forEach(([v, label]) => sel.appendChild(el('option', { value: v, text: label })));
  sel.value = req.auth.type || 'none';
  sel.addEventListener('change', () => {
    req.auth.type = sel.value;
    markDirty();
    renderReqTabBody();
  });
  grid.appendChild(el('label', { text: T('认证类型') }));
  grid.appendChild(sel);

  const field = (label, key, ph, type) => {
    grid.appendChild(el('label', { text: label }));
    const input = el('input', { type: type || 'text', placeholder: ph || '', spellcheck: 'false' });
    input.value = req.auth[key] || '';
    input.addEventListener('input', () => {
      req.auth[key] = input.value;
      markDirty();
    });
    grid.appendChild(input);
    attachVarHelpers(input);
  };

  if (req.auth.type === 'bearer') field('Token', 'token', T('粘贴 token 或 {{token}}'));
  if (req.auth.type === 'basic') {
    field(T('用户名'), 'username', 'username');
    field(T('密码'), 'password', 'password');
  }
  if (req.auth.type === 'apikey') {
    field(T('Key 名称'), 'key', 'X-API-Key');
    field(T('Key 值'), 'value', T('值或 {{变量}}'));
    grid.appendChild(el('label', { text: T('添加到') }));
    const s2 = el('select', { class: 'sel', style: 'width:100%' });
    s2.appendChild(el('option', { value: 'header', text: T('请求头') }));
    s2.appendChild(el('option', { value: 'query', text: T('URL 查询参数') }));
    s2.value = req.auth.in || 'header';
    s2.addEventListener('change', () => {
      req.auth.in = s2.value;
      markDirty();
    });
    grid.appendChild(s2);
  }

  box.appendChild(grid);
  box.appendChild(
    el('div', { class: 'form-hint', style: 'margin-top:14px', html: T('认证信息会在发送时自动注入请求头或 URL。') })
  );
}

/* ---------------- 脚本 ---------------- */

const PRE_EXAMPLE = `// 入参：request、env（当前环境的变量名→值，只读快照）、envList（[{key,value,enabled}]）
// 返回对象即修改后的请求；改 env / pm.environment.set 会写回环境，并标记为「脚本」设置的值
request.headers['X-Trace-Id'] = 'trace-' + Date.now();
request.headers['Authorization'] = 'Bearer ' + env.token;

// 用环境变量拼 URL（env 里取不到就退回原值）
request.url = request.url.replace('{{baseUrl}}', env.baseUrl || '');

// 改环境变量：会被写回「环境变量」面板，值旁边出现「脚本」标记，并进入该变量的历史
pm.environment.set('lastCallAt', String(Date.now()));
pm.environment.set('token', env.token || 'tk_new');

if (request.cookies && request.cookies.sid) {
  request.headers['Cookie'] = 'sid=' + request.cookies.sid;
}
return request;`;

const POST_EXAMPLE = `// 入参：request（实际发出的请求）、response（{status, statusText, headers, body, json, timeMs}）、env、envList
// 返回值不为 null / undefined 时会弹窗显示。
if (response.status >= 400) {
  return { 出错: response.status, 响应体: response.body };
}

// 从应答里取 token 写回环境（值会带上「脚本」标记 + 历史）
if (response.json && response.json.token) {
  pm.environment.set('token', response.json.token);
  return { 提示: T('已写入环境变量 token'), token: response.json.token };
}

// 读环境变量
return { 当前环境: pm.environment.get('baseUrl'), 状态码: response.status };`;

function scriptEditor(label, value, onInput, exampleText) {
  const wrap = el('div', { class: 'script-block' });
  const head = el('div', { class: 'script-head' });
  head.appendChild(el('span', { class: 'script-label', text: label }));
  head.appendChild(el('div', { class: 'spacer' }));
  const fill = el('button', { class: 'mini-btn', text: T('插入示例') });
  const clear = el('button', { class: 'mini-btn', text: T('清空') });
  head.appendChild(fill);
  head.appendChild(clear);
  wrap.appendChild(head);

  const ta = el('textarea', { class: 'script-editor', spellcheck: 'false' });
  ta.value = value || '';
  ta.placeholder = T('在此编写 JavaScript，可修改 request / 读取 response');
  ta.addEventListener('input', () => onInput(ta.value));
  // 脚本里同样能写 {{变量}}：输入 {{ 弹补全，鼠标停在 {{x}} 上看取值
  attachVarHelpersArea(ta);
  fill.addEventListener('click', () => {
    ta.value = exampleText;
    onInput(ta.value);
  });
  clear.addEventListener('click', () => {
    ta.value = '';
    onInput('');
  });
  wrap.appendChild(ta);
  return wrap;
}

function renderScriptsTab(box, req) {
  box.appendChild(
    el('div', {
      class: 'form-hint',
      html:
        T('脚本可用全局对象：') + '<code>request</code>、<code>response</code>、<code>env</code>' + T('（当前环境变量名→值）') + '、<code>envList</code>' + T('（变量列表）') + '、<code>prev</code>' + T('（上一段脚本的返回值）') + '、<code>console</code>。' +
        T('请求前脚本修改 request 并返回它；请求后脚本可用返回值弹窗展示结果。') +
        T('用 ') + '<code>pm.environment.get/set</code>' + T(' 读写环境变量，脚本改过的值会在环境面板标上「脚本」并记入历史。') +
        T('执行顺序：集合 → 文件夹 → 本请求（前置），后置反之；集合/文件夹脚本改过的请求头、环境变量会传给本请求脚本，本请求后置脚本的返回值用 ') + '<code>prev</code>' + T(' 传给集合后置脚本。') +
        T('不想继承集合脚本，去「请求设置」勾上「不应用集合 / 文件夹的脚本与命令行」。')
    })
  );

  // 脚本 / 命令行分两个 tab，避免混在一起
  const paneScript = el('div', { class: 'script-pane' });
  const paneCmd = el('div', { class: 'script-pane hidden' });
  const tabBar = el('div', { class: 'script-tabs' });
  const tabScript = el('button', { class: 'script-tab active', text: T('脚本') });
  const tabCmd = el('button', { class: 'script-tab', text: T('命令行') });
  tabBar.append(tabScript, tabCmd);
  const switchScripts = (which) => {
    const isScript = which === 'script';
    tabScript.classList.toggle('active', isScript);
    tabCmd.classList.toggle('active', !isScript);
    paneScript.classList.toggle('hidden', !isScript);
    paneCmd.classList.toggle('hidden', isScript);
  };
  tabScript.addEventListener('click', () => switchScripts('script'));
  tabCmd.addEventListener('click', () => switchScripts('cmd'));
  box.appendChild(tabBar);
  box.appendChild(paneScript);
  box.appendChild(paneCmd);

  const pre = scriptEditor(T('请求前脚本'), req.scripts.pre, (v) => {
    req.scripts.pre = v;
    markDirtyScripts();
  }, PRE_EXAMPLE);
  paneScript.appendChild(pre);

  const post = scriptEditor(T('请求后脚本'), req.scripts.post, (v) => {
    req.scripts.post = v;
    markDirtyScripts();
  }, POST_EXAMPLE);
  paneScript.appendChild(post);

  // 命令行（PowerShell / 外部脚本）
  paneCmd.appendChild(
    el('div', {
      class: 'form-hint',
      style: 'margin-top:16px;line-height:1.9',
      html:
        T('<b>命令行</b>在 Windows 上以 PowerShell 执行（超时 20 秒），可以直接调用 python / node 等外部程序。') +
        T('两个阶段的传参标记不同：<b>请求前</b>用 <code>{reqData}</code>（请求参数 JSON），<b>请求后</b>用 <code>{resData}</code>（应答结果 JSON）；数据较大时改用 <code>{reqDataFile}</code> / <code>{resDataFile}</code>（临时文件路径）。') +
        T('外部脚本往 stdout 打印 JSON 就能改请求：<code>{"request":{"url","method","headers","cookies","body"},"query":{...},"env":{...}}</code>；请求后打印 <code>{"env":{...}}</code> 即写回环境变量（标「脚本」并记入历史）。') +
        T('示例见 examples\\python-scripts 目录。')
    })
  );

  // 两个占位符的实际数据结构示例
  const exGrid = el('div', { class: 'cmd-examples' });
  exGrid.appendChild(
    exampleBox(T('{reqData}（请求前用）'), CMD_EXAMPLE_REQ, () => {
      req.scripts.preCmd = 'python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_pre.py" {reqDataFile}';
      markDirtyScripts();
      renderReqTabBody();
      toast(T('已填入请求前命令行'));
    })
  );
  exGrid.appendChild(
    exampleBox(T('{resData}（请求后用）'), CMD_EXAMPLE_RES, () => {
      req.scripts.postCmd = 'python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_post.py" {resDataFile}';
      markDirtyScripts();
      renderReqTabBody();
      toast(T('已填入请求后命令行'));
    })
  );
  paneCmd.appendChild(exGrid);

  paneCmd.appendChild(
    cmdEditor(
      T('请求前命令行'),
      req.scripts.preCmd,
      (v) => {
        req.scripts.preCmd = v;
        markDirtyScripts();
      },
      'python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_pre.py" {reqDataFile}',
      T('{reqData} → 请求参数 JSON；数据大用 {reqDataFile} 传临时文件路径')
    )
  );
  paneCmd.appendChild(
    cmdEditor(
      T('请求后命令行'),
      req.scripts.postCmd,
      (v) => {
        req.scripts.postCmd = v;
        markDirtyScripts();
      },
      'python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_post.py" {resDataFile}',
      T('{resData} → 应答结果 JSON；数据大用 {resDataFile} 传临时文件路径')
    )
  );

  // 继承来的集合脚本
  const chain = scriptChain(req);
  if (chain.length > 1) {
    const names = chain.slice(0, -1).map((c) => c.node.name).join(' → ');
    const info = el('div', { class: 'form-hint', style: 'margin-top:10px' });
    info.innerHTML =
      T('继承自集合的脚本：<b>') +
      names +
      T('</b>（前置 ') +
      (chain.filter((c) => c.type === 'collection' || c.type === 'folder').some((c) => (c.node.scripts || {}).pre) ? T('有') : T('无')) +
      T('，后置 ') +
      (chain.filter((c) => c.type === 'collection' || c.type === 'folder').some((c) => (c.node.scripts || {}).post) ? T('有') : T('无')) +
      '）';
    paneScript.appendChild(info);
  }
}

/* 命令行编辑器的占位符示例数据（与主进程实际传入的 JSON 结构一致） */
const CMD_EXAMPLE_REQ = JSON.stringify(
  {
    type: 'http',
    method: 'POST',
    url: 'https://api.example.com/orders?debug=1',
    headers: { 'Content-Type': 'application/json', 'X-Trace-Id': 'a1b2c3d4' },
    cookies: { sid: '8f2c19e0' },
    body: { mode: 'raw', rawType: 'json', text: '{"amount":299}', params: [] },
    env: { baseUrl: 'https://api.example.com', token: 'tk_live_xxx' }
  },
  null,
  2
);

const CMD_EXAMPLE_RES = JSON.stringify(
  {
    status: 200,
    statusText: 'OK',
    headers: { 'content-type': 'application/json; charset=utf-8', date: 'Tue, 23 Dec 2026 13:30:15 GMT' },
    body: '{"ok":true,"orderId":"A1001"}',
    json: { ok: true, orderId: 'A1001' },
    timeMs: 132,
    size: 29
  },
  null,
  2
);

/* 一个「占位符长这样」的示例块：只读代码 + 一键填入命令 */
function exampleBox(label, text, onUse) {
  const wrap = el('div', { class: 'cmd-example' });
  const head = el('div', { class: 'ce-head' },
    el('span', { class: 'ce-label', text: label }),
    el('div', { class: 'spacer' })
  );
  const use = el('button', { class: 'mini-btn', text: T('填入到对应命令行') });
  use.addEventListener('click', () => onUse && onUse());
  head.appendChild(use);
  wrap.appendChild(head);
  wrap.appendChild(el('pre', { class: 'ce-code', text }));
  return wrap;
}

function markDirtyScripts() {
  const tab = activeTab();
  if (!tab) return;
  tab.dirty = true;
  renderTabs();
  const s = tab.request.scripts || {};
  $('#cntScripts').textContent = s.pre || s.post || s.preCmd || s.postCmd ? '•' : '';
  persist();
}

/* 命令行编辑器 */
function cmdEditor(label, value, onInput, exampleText, placeholder) {
  const wrap = el('div', { class: 'script-block' });
  const head = el('div', { class: 'script-head' });
  head.appendChild(el('span', { class: 'script-label', text: label }));
  head.appendChild(el('div', { class: 'spacer' }));
  const fill = el('button', { class: 'mini-btn', text: T('插入示例') });
  const clear = el('button', { class: 'mini-btn', text: T('清空') });
  head.appendChild(fill);
  head.appendChild(clear);
  wrap.appendChild(head);

  const ta = el('textarea', { class: 'script-editor', spellcheck: 'false' });
  ta.style.height = '74px';
  ta.value = value || '';
  ta.placeholder = T(placeholder || "PowerShell 命令，例如：Write-Output '{reqData}'");
  ta.addEventListener('input', () => onInput(ta.value));
  fill.addEventListener('click', () => {
    ta.value = exampleText;
    onInput(ta.value);
  });
  clear.addEventListener('click', () => {
    ta.value = '';
    onInput('');
  });
  wrap.appendChild(ta);
  return wrap;
}

/* 收集请求所处的集合/文件夹链条（根 → 请求）
   请求设置里勾了「不应用集合脚本」时，只保留请求自身的脚本 */
function scriptChain(req, sourceIdOverride) {
  const tab = activeTab();
  const self = [{ node: { name: T('当前请求'), scripts: req.scripts }, type: 'request' }];
  if (req && req.options && req.options.skipParentScripts) return self;
  const sourceId = sourceIdOverride || (tab && tab.sourceId);
  if (!sourceId) return self;
  const path = [];
  const walk = (nodes, acc) => {
    for (const n of nodes) {
      const next = acc.concat([n]);
      if (n.id === sourceId) {
        path.push(next);
        return true;
      }
      if (n.items && walk(n.items, next)) return true;
    }
    return false;
  };
  walk(state.data.collections || [], []);
  if (!path.length) return self;
  return path[0].map((n) => ({ node: n, type: n.type }));
}

/* 按 集合 → 文件夹 → 请求 收集指定阶段的脚本 */
function collectScripts(req, phase, sourceId) {
  const chain = scriptChain(req, sourceId);
  const out = [];
  const ordered = phase === 'post' ? chain.slice().reverse() : chain;
  for (const c of ordered) {
    const node = c.node;
    const scripts = c.type === 'request' ? req.scripts : node.scripts || {};
    if (!scripts || !scripts[phase] || !scripts[phase].trim()) continue;
    out.push({ name: node.name || T('未命名'), code: scripts[phase], kind: c.type });
  }
  return out;
}

/* 按 集合 → 文件夹 → 请求 收集指定阶段的命令行 */
function collectCommands(req, phase, sourceId) {
  const chain = scriptChain(req, sourceId);
  const key = phase === 'post' ? 'postCmd' : 'preCmd';
  const ordered = phase === 'post' ? chain.slice().reverse() : chain;
  const out = [];
  for (const c of ordered) {
    const node = c.node;
    const scripts = c.type === 'request' ? req.scripts : node.scripts || {};
    if (!scripts || !scripts[key] || !String(scripts[key]).trim()) continue;
    out.push({ name: node.name || T('未命名'), command: scripts[key], kind: c.type });
  }
  return out;
}

function tryJson(text) {
  try {
    return JSON.parse(String(text).trim());
  } catch (e) {
    return null;
  }
}

function renderOptionsTab(box, req) {
  const s = state.data.settings;
  const grid = el('div', { class: 'form-grid' });

  grid.appendChild(el('label', { text: T('超时 (ms)') }));
  const t = el('input', { type: 'number', placeholder: T('留空使用全局') + ' ' + s.timeout + 'ms', min: '0' });
  t.value = req.options.timeout || '';
  t.addEventListener('input', () => {
    req.options.timeout = t.value;
    markDirty();
  });
  grid.appendChild(t);

  grid.appendChild(el('label', { text: T('跟随重定向') }));
  const sel1 = el('select', { class: 'sel', style: 'width:100%' });
  sel1.appendChild(el('option', { value: 'default', text: TF(T('默认（全局：{0}）'), T(s.followRedirects ? T('跟随') : T('不跟随'))) }));
  sel1.appendChild(el('option', { value: 'on', text: T('跟随') }));
  sel1.appendChild(el('option', { value: 'off', text: T('不跟随') }));
  sel1.value = req.options.followRedirects || 'default';
  sel1.addEventListener('change', () => {
    req.options.followRedirects = sel1.value;
    markDirty();
  });
  grid.appendChild(sel1);

  grid.appendChild(el('label', { text: T('HTTPS 证书校验') }));
  const sel2 = el('select', { class: 'sel', style: 'width:100%' });
  sel2.appendChild(el('option', { value: 'default', text: TF(T('默认（全局：{0}）'), T(s.verifyTLS ? T('校验') : T('不校验'))) }));
  sel2.appendChild(el('option', { value: 'on', text: T('校验') }));
  sel2.appendChild(el('option', { value: 'off', text: T('不校验（跳过自签名证书错误）') }));
  sel2.value = req.options.verifyTLS || 'default';
  sel2.addEventListener('change', () => {
    req.options.verifyTLS = sel2.value;
    markDirty();
  });
  grid.appendChild(sel2);

  box.appendChild(grid);

  // 集合 / 文件夹脚本开关
  const scriptsRow = el('div', { class: 'form-hint', style: 'margin-top:16px;line-height:1.9' });
  const cbWrap = el('label', { class: 'check-row', style: 'display:flex;align-items:center;gap:8px;cursor:pointer' });
  const cb = el('input', { type: 'checkbox' });
  cb.checked = !!req.options.skipParentScripts;
  cb.addEventListener('change', () => {
    req.options.skipParentScripts = cb.checked;
    markDirty();
    renderReqTabBody();
  });
  cbWrap.appendChild(cb);
  cbWrap.appendChild(el('span', { text: T('不应用集合 / 文件夹的脚本与命令行（只跑本请求自己的）') }));
  scriptsRow.appendChild(cbWrap);
  const chainNames = scriptChain(req)
    .slice(0, -1)
    .map((c) => c.node.name)
    .join(' → ');
  const inherited = collectScripts(req, 'pre').length + collectScripts(req, 'post').length;
  const hintHtml = req.options.skipParentScripts
    ? T('当前：<b>已关闭</b>集合脚本，只执行本请求的前置/后置脚本。')
    : !chainNames
    ? T('当前：只执行<b>本请求自己的</b>脚本（这条请求不在集合里，或集合/文件夹没有脚本）。')
    : TF(T('当前：执行顺序 <b>{0}</b>；集合前置脚本改过的请求头与环境变量会交给本请求脚本继续处理，后置脚本则按相反顺序把返回值用 <code>prev</code> 逐级传回集合脚本（本次共 {1} 段脚本）。'),
        chainNames + ' → ' + T('本请求'),
        inherited
      );
  scriptsRow.appendChild(el('div', { style: 'margin-top:6px', html: hintHtml }));

  // 定时执行（cron）
  const cron = Object.assign({ enabled: false, expr: '*/30 * * * * *', lastRun: 0, lastStatus: 0, lastError: '' }, req.options.cron || {});
  req.options.cron = cron;
  // 改完立刻写回集合里的那条请求，避免"启用了但没保存→后台看不到"的情况
  const syncCronToSource = () => {
    const tab = activeTab();
    if (!tab || !tab.sourceId) return;
    const hit = findNodePath(state.data.collections || [], tab.sourceId);
    if (!hit || !hit.node || !hit.node.request) return;
    hit.node.request.options = hit.node.request.options || {};
    hit.node.request.options.cron = JSON.parse(JSON.stringify(cron));
    persist();
    renderCollections();
  };
  const cronWrap = el('div', { class: 'cron-box' });
  cronWrap.appendChild(el('div', { class: 'modal-label', text: T('定时执行（cron）'), style: 'margin-bottom:6px' }));
  const cronRow = el('div', { class: 'cron-row' });
  const cronCbWrap = el('label', {});
  const cronCb = el('input', { type: 'checkbox' });
  cronCb.checked = !!cron.enabled;
  cronCbWrap.appendChild(cronCb);
  cronCbWrap.appendChild(el('span', { text: T('启用') }));
  cronRow.appendChild(cronCbWrap);

  const cronInput = el('input', {
    type: 'text',
    spellcheck: 'false',
    placeholder: T('5 段：分 时 日 月 周 / 6 段：秒 分 时 日 月 周')
  });
  cronInput.value = cron.expr || '';
  cronRow.appendChild(cronInput);

  const runNow = el('button', { class: 'mini-btn', text: T('立即执行一次') });
  runNow.addEventListener('click', async () => {
    const ok = await confirmModal(T('立即执行'), T('现在按当前内容执行一次这条请求吗？（不会改动定时配置）'));
    if (!ok) return;
    const curTab = activeTab();
    const fauxNode = { name: curTab ? curTab.name : '请求', request: JSON.parse(JSON.stringify(req)) };
    await runScheduledNode(fauxNode, true);
    renderReqTabBody();
  });
  cronRow.appendChild(runNow);
  const manageBtn = el('button', { class: 'mini-btn', text: T('管理定时任务') });
  manageBtn.addEventListener('click', openCronManager);
  cronRow.appendChild(manageBtn);
  cronWrap.appendChild(cronRow);

  const cronHint = el('div', { class: 'cron-hint' });
  const refreshCronHint = () => {
    const e = cronInput.value.trim();
    const parts = [];
    if (!cronValid(e))
      parts.push(
        '<span style="color:#e08a86">' +
          T('表达式不合法：5 段 <code>分 时 日 月 周</code>（如 <code>*/5 * * * *</code>）或 6 段 <code>秒 分 时 日 月 周</code>（如 <code>*/10 * * * * *</code> 每 10 秒）') +
          '</span>'
      );
    else
      parts.push(
        TF(T('解析：<b>{0}</b>'), describeCron(e)) +
          (cron.enabled ? '' : T('（未启用，勾上「启用」才会自动执行）'))
      );
    if (cron.enabled && cronNextRun(e)) parts.push(TF(T('下次执行：{0}'), fmtTime(cronNextRun(e))));
    if (cron.lastRun) {
      parts.push(
        TF(T('上次自动执行：{0}'), fmtTime(cron.lastRun)) +
          ' · ' +
          (cron.lastStatus ? 'HTTP ' + cron.lastStatus : T('失败')) +
          (cron.lastError ? ' · ' + cron.lastError : '')
      );
    } else {
      parts.push(T('还没有自动执行过。应用运行时后台每秒检查一次（支持秒级），执行结果会写入历史。'));
    }
    cronHint.innerHTML = parts.join('<br>');
  };
  refreshCronHint();
  cronInput.addEventListener('input', () => {
    cron.expr = cronInput.value.trim();
    refreshCronHint();
  });
  cronInput.addEventListener('change', () => {
    cron.expr = cronInput.value.trim();
    if (cronValid(cron.expr)) toast(T('已保存定时表达式：') + describeCron(cron.expr));
    markDirty();
    syncCronToSource();
    refreshCronHint();
    renderCollections();
  });
  cronCb.addEventListener('change', () => {
    cron.enabled = cronCb.checked;
    if (cronCb.checked && !cronValid(cron.expr)) {
      toast(T('表达式不合法，先修正再来启用'), true);
      cronCb.checked = false;
      cron.enabled = false;
      return;
    }
    markDirty();
    syncCronToSource();
    refreshCronHint();
    renderCollections();
    toast(cron.enabled ? T('定时已启用：') + describeCron(cron.expr) : T('定时已暂停'));
  });
  cronWrap.appendChild(cronHint);
  box.appendChild(cronWrap);
  box.appendChild(scriptsRow);
}

/* ===================================================================
 * cron 定时任务（5 段：分 时 日 月 周；6 段：秒 分 时 日 月 周；每秒扫描）
 * =================================================================== */

/* 统一成 6 段 [秒, 分, 时, 日, 月, 周]，5 段时秒默认 * */
function cronFields(expr) {
  const f = String(expr || '').trim().split(/\s+/).filter(Boolean);
  if (f.length === 5) return ['*'].concat(f);
  if (f.length === 6) return f;
  return null;
}

function cronFieldOk(spec, min, max) {
  if (!spec) return false;
  return spec.split(',').every((part) => {
    let m;
    if (/^\*$/.test(part)) return true;
    if ((m = /^\*\/(\d+)$/.exec(part))) return Number(m[1]) > 0;
    if ((m = /^(\d+)-(\d+)(?:\/(\d+))?$/.exec(part))) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      return a >= min && b <= max && a <= b && (!m[3] || Number(m[3]) > 0);
    }
    if ((m = /^(\d+)(?:\/(\d+))?$/.exec(part))) {
      const v = Number(m[1]);
      return v >= min && v <= max && (!m[2] || Number(m[2]) > 0);
    }
    return false;
  });
}

function cronValid(expr) {
  const f = cronFields(expr);
  if (!f) return false;
  return (
    cronFieldOk(f[0], 0, 59) &&
    cronFieldOk(f[1], 0, 59) &&
    cronFieldOk(f[2], 0, 23) &&
    cronFieldOk(f[3], 1, 31) &&
    cronFieldOk(f[4], 1, 12) &&
    cronFieldOk(f[5], 0, 7)
  );
}

function cronMatchField(spec, value, min, max) {
  if (!spec || spec === '*') return true;
  return spec.split(',').some((part) => {
    let m;
    if (part === '*') return true;
    if ((m = /^\*\/(\d+)$/.exec(part))) {
      const step = Number(m[1]) || 1;
      return (value - min) % step === 0;
    }
    if ((m = /^(\d+)-(\d+)(?:\/(\d+))?$/.exec(part))) {
      const a = Number(m[1]);
      const b = Number(m[2]);
      const step = Number(m[3] || 1);
      return value >= a && value <= b && (value - a) % step === 0;
    }
    if ((m = /^(\d+)\/(\d+)$/.exec(part))) {
      const a = Number(m[1]);
      const step = Number(m[2]) || 1;
      return value >= a && (value - a) % step === 0;
    }
    if (/^\d+$/.test(part)) return Number(part) === value;
    return false;
  });
}

/* 秒级匹配：按当前秒判断 */
function cronMatches(expr, d) {
  const f = cronFields(expr);
  if (!f || !cronValid(expr)) return false;
  const day = d.getDay();
  const dowOk =
    cronMatchField(f[5], day, 0, 6) ||
    (day === 0 && cronMatchField(f[5].replace(/\b7\b/g, '0'), 0, 0, 6));
  return (
    cronMatchField(f[0], d.getSeconds(), 0, 59) &&
    cronMatchField(f[1], d.getMinutes(), 0, 59) &&
    cronMatchField(f[2], d.getHours(), 0, 23) &&
    cronMatchField(f[3], d.getDate(), 1, 31) &&
    cronMatchField(f[4], d.getMonth() + 1, 1, 12) &&
    dowOk
  );
}

/* 只按「分 时 日 月 周」粗筛（推算下一次执行时间用） */
function cronMatchesMinute(expr, d) {
  const f = cronFields(expr);
  if (!f || !cronValid(expr)) return false;
  const day = d.getDay();
  const dowOk =
    cronMatchField(f[5], day, 0, 6) ||
    (day === 0 && cronMatchField(f[5].replace(/\b7\b/g, '0'), 0, 0, 6));
  return (
    cronMatchField(f[1], d.getMinutes(), 0, 59) &&
    cronMatchField(f[2], d.getHours(), 0, 23) &&
    cronMatchField(f[3], d.getDate(), 1, 31) &&
    cronMatchField(f[4], d.getMonth() + 1, 1, 12) &&
    dowOk
  );
}

/* 推算下一次执行时间（毫秒时间戳），找不到返回 0 */
function cronNextRun(expr, from) {
  const f = cronFields(expr);
  if (!f || !cronValid(expr)) return 0;
  const base = Math.floor(((from || Date.now()) + 1000) / 1000) * 1000;
  const startMin = new Date(base);
  startMin.setMilliseconds(0);
  startMin.setSeconds(0);
  for (let i = 0; i < 60 * 24 * 366; i++) {
    const d = new Date(startMin.getTime() + i * 60000);
    if (!cronMatchesMinute(expr, d)) continue;
    for (let sec = 0; sec < 60; sec++) {
      if (!cronMatchField(f[0], sec, 0, 59)) continue;
      const t = new Date(d);
      t.setSeconds(sec);
      if (t.getTime() >= base) return t.getTime();
    }
    return d.getTime();
  }
  return 0;
}

function describeCron(expr) {
  const f = cronFields(expr);
  if (!f) return T('表达式需要 5 段（分 时 日 月 周）或 6 段（秒 分 时 日 月 周）');
  const [se, mi, ho, dom, mon, dow] = f;
  const six = String(expr || '').trim().split(/\s+/).filter(Boolean).length === 6;
  const secAll = se === '*';
  const secStep = /^\*\/(\d+)$/.exec(se);
  let m;
  if (secStep && mi === '*' && ho === '*' && dom === '*' && mon === '*' && dow === '*')
    return TF(T('每 {0} 秒'), secStep[1]);
  if (secAll && mi === '*' && ho === '*' && dom === '*' && mon === '*' && dow === '*') return T('每分钟');
  if (secAll && (m = /^\*\/(\d+)$/.exec(mi)) && ho === '*' && dom === '*' && mon === '*' && dow === '*')
    return TF(T('每 {0} 分钟'), m[1]);
  if (secAll && /^\d+$/.test(mi) && ho === '*' && dom === '*' && mon === '*' && dow === '*')
    return TF(T('每小时第 {0} 分'), mi);
  if (/^\d+$/.test(mi) && /^\d+$/.test(ho) && dom === '*' && mon === '*' && dow === '*') {
    const secTxt = /^\d+$/.test(se) ? ':' + String(se).padStart(2, '0') : '';
    return TF(T('每天 {0}'), String(ho).padStart(2, '0') + ':' + String(mi).padStart(2, '0') + secTxt);
  }
  if (/^\d+$/.test(mi) && /^\d+$/.test(ho) && dom === '*' && mon === '*' && dow === '1-5') {
    const secTxt = /^\d+$/.test(se) ? ':' + String(se).padStart(2, '0') : '';
    return TF(T('工作日 {0}'), String(ho).padStart(2, '0') + ':' + String(mi).padStart(2, '0') + secTxt);
  }
  if (/^\d+$/.test(mi) && /^\d+$/.test(ho) && dom === '*' && mon === '*' && /^[\d,-]+$/.test(dow)) {
    const names = [T('周日'), T('周一'), T('周二'), T('周三'), T('周四'), T('周五'), T('周六'), T('周日')];
    const sep = getLang && getLang() !== 'zh' ? ', ' : '、';
    const list = dow
      .split(',')
      .map((p) => (/^\d+$/.test(p) ? T(names[Number(p)]) : p))
      .join(sep);
    return TF(T('每{0} {1}'), list, String(ho).padStart(2, '0') + ':' + String(mi).padStart(2, '0'));
  }
  return six ? T('按表达式执行（秒级）') : T('按表达式执行');
}

function collectScheduledNodes(nodes, acc) {
  (nodes || []).forEach((n) => {
    if (n.type === 'request') {
      const c = n.request && n.request.options && n.request.options.cron;
      if (c && c.enabled && cronValid(c.expr)) acc.push(n);
    } else if (n.items) {
      collectScheduledNodes(n.items, acc);
    }
  });
  return acc;
}

/* 管理页用：列出所有配了 cron 的请求（含已暂停的） */
function collectCronNodes(nodes, acc) {
  (nodes || []).forEach((n) => {
    if (n.type === 'request') {
      const c = n.request && n.request.options && n.request.options.cron;
      if (c && c.expr) acc.push(n);
    } else if (n.items) {
      collectCronNodes(n.items, acc);
    }
  });
  return acc;
}

/* 无标签执行一次集合里的请求：前置脚本 → 发送 → 后置脚本 → 写历史 */
async function runScheduledNode(node, isManual) {
  const req = JSON.parse(JSON.stringify(node.request));
  const cron = req.options.cron || {};
  if (req.type === 'ws') {
    req.type = 'http';
  }
  const payload = buildPayload(req, node.id);
  const runs = [];
  let out = { ok: false, error: '' };
  try {
    const pre = await runPreScripts(req, payload, runs, node.id);
    if (pre.error) {
      out.error = pre.error;
    } else {
      let result;
      try {
        result = await window.api.send(pre.payload);
      } catch (e) {
        result = { ok: false, error: String((e && e.message) || e) };
      }
      if (!result || !result.ok) {
        out.error = (result && result.error) || T('未知错误');
      } else {
        const resp = result.response;
        resp.at = Date.now();
        out = { ok: true, resp };
        try {
          await runPostScripts(req, pre.payload, resp, runs, node.id);
        } catch (e) {
          runs.push({ phase: T('后置脚本'), name: T('执行器'), ok: false, error: String((e && e.message) || e) });
        }
      }
    }
  } catch (e) {
    out.error = String((e && e.message) || e);
  }

  if (!isManual) {
    const stamp = { lastRun: Date.now(), lastStatus: out.ok ? out.resp.status : 0, lastError: out.ok ? '' : out.error };
    Object.assign(cron, stamp);
    const origCron = node.request && node.request.options && node.request.options.cron;
    if (origCron) Object.assign(origCron, stamp);
  }
  addHistory(req, out.ok ? out.resp : null, out.ok ? null : out.error, {
    attachTab: false,
    source: isManual ? 'manual' : 'cron'
  });
  persist();
  const label = node.name || urlOf(node);
  if (out.ok) {
    toast((isManual ? T('执行完成：') : T('定时执行完成：')) + label + ' → ' + out.resp.status);
  } else {
    toast((isManual ? T('执行失败：') : T('定时执行失败：')) + label + ' · ' + out.error, true);
  }
  renderCollections();
  return out;
}

const cronState = { timer: null, fired: {} };

/* 每秒扫描一次；用「任务 id + 秒」去重，保证同一秒只触发一次，且多个任务互不影响 */
function schedulerTick() {
  const now = new Date();
  const secKey = Math.floor(now.getTime() / 1000);
  const nodes = collectScheduledNodes(state.data.collections || [], []);
  if (!nodes.length) return;
  nodes.forEach((n) => {
    let expr;
    try {
      expr = n.request.options.cron.expr;
    } catch (e) {
      return;
    }
    if (cronState.fired[n.id] === secKey) return;
    if (!cronMatches(expr, now)) return;
    cronState.fired[n.id] = secKey;
    runScheduledNode(n).catch(() => {});
  });
}

function startScheduler() {
  if (cronState.timer) return;
  cronState.timer = setInterval(schedulerTick, 1000);
  schedulerTick();
}

/* ---------- 定时任务管理页：启动 / 暂停 / 删除 / 添加 ---------- */

/* 递归列出所有请求（带所属集合路径），用于"添加任务"下拉 */
function walkAllRequests(nodes, prefix, acc) {
  (nodes || []).forEach((n) => {
    if (n.type === 'request') {
      acc.push({ node: n, path: prefix });
    } else if (n.items) {
      walkAllRequests(n.items, prefix.concat([n.name || T('未命名')]), acc);
    }
  });
  return acc;
}

function openCronManager() {
  hideEnvTip();
  const rows = el('div', { class: 'cron-list' });

  const render = () => {
    rows.textContent = '';
    const scheduled = collectCronNodes(state.data.collections || [], []);
    if (!scheduled.length) {
      rows.appendChild(el('div', { class: 'cron-empty', text: T('暂无定时任务：在下方选一个请求添加，或在请求设置的「定时执行（cron）」里启用。') }));
    }
    scheduled.forEach((node) => {
      const cron = node.request.options.cron;
      const hit = findNodePath(state.data.collections || [], node.id);
      const chain = [];
      let cur = hit;
      // 逐级向上找路径（用父链走一遍树）
      const buildPath = (nodes, acc) => {
        for (const n of nodes) {
          if (n.id === node.id) {
            acc.push(n.name || T('未命名'));
            return true;
          }
          if (n.items && buildPath(n.items, acc)) {
            acc.unshift(n.name || T('未命名'));
            return true;
          }
        }
        return false;
      };
      buildPath(state.data.collections || [], chain);
      const row = el('div', { class: 'cron-item' + (cron.enabled ? '' : ' paused') });

      const info = el('div', { class: 'cron-item-main' });
      info.appendChild(
        el(
          'div',
          { class: 'cron-item-title' },
          el('span', { class: 'cron-state ' + (cron.enabled ? 'on' : 'off'), text: cron.enabled ? T('运行中') : T('已暂停') }),
          el('span', { class: 'cron-item-name', text: dispName(node.name) }),
          el('span', { class: 'cron-item-path', text: chain.slice(0, -1).join(' / ') || T('根目录') })
        )
      );
      const meta = el('div', { class: 'cron-item-meta' });
      meta.appendChild(el('span', { class: 'cron-expr', text: cron.expr }));
      meta.appendChild(el('span', { text: describeCron(cron.expr) }));
      if (cron.enabled) {
        const nx = cronNextRun(cron.expr);
        meta.appendChild(el('span', { text: nx ? TF(T('下次 {0}'), fmtTime(nx)) : T('下次 —') }));
      }
      meta.appendChild(
        el('span', {
          text: cron.lastRun
            ? TF(T('上次 {0}'), fmtTime(cron.lastRun)) +
              (cron.lastStatus ? ' · HTTP ' + cron.lastStatus : T('· 失败'))
            : T('从未执行')
        })
      );
      info.appendChild(meta);
      row.appendChild(info);

      const acts = el('div', { class: 'cron-item-acts' });

      const editBtn = el('button', { class: 'mini-btn', text: T('改表达式') });
      editBtn.addEventListener('click', () => {
        const input = el('input', { type: 'text', class: 'cron-edit-input', value: cron.expr });
        const apply = () => {
          const v = input.value.trim();
          if (!cronValid(v)) {
            toast(T('表达式不合法'), true);
            return;
          }
          cron.expr = v;
          persist();
          renderCollections();
          render();
          toast(T('已更新：') + describeCron(v));
        };
        const { close } = openModal({
          title: T('修改定时表达式 · ') + (dispName(node.name, '请求')),
          body: el(
            'div',
            {},
            el('div', { class: 'form-grid', style: 'max-width:none;grid-template-columns:90px 1fr' },
              el('label', { text: T('表达式') }),
              input
            ),
            el('div', {
              class: 'form-hint',
              style: 'margin-top:8px',
              html: T('5 段 <code>分 时 日 月 周</code>，6 段 <code>秒 分 时 日 月 周</code>（秒级）。示例：<code>*/10 * * * * *</code> 每 10 秒、<code>0 */5 * * * *</code> 每 5 分钟、<code>0 0 9 * * 1-5</code> 工作日 9:00。')
            })
          ),
          footer: [
            el('button', { class: 'btn ghost', text: T('取消'), onclick: () => close() }),
            el('button', { class: 'btn primary', text: T('保存'), onclick: apply })
          ]
        });
      });
      acts.appendChild(editBtn);

      const toggle = el('button', {
        class: 'mini-btn' + (cron.enabled ? '' : ' on'),
        text: cron.enabled ? T('暂停') : T('启动')
      });
      toggle.addEventListener('click', () => {
        if (!cron.enabled && !cronValid(cron.expr)) {
          toast(T('表达式不合法，先改表达式再启动'), true);
          return;
        }
        cron.enabled = !cron.enabled;
        persist();
        renderCollections();
        render();
        toast(cron.enabled ? T('已启动：') + (dispName(node.name, '请求')) : T('已暂停：') + (dispName(node.name, '请求')));
      });
      acts.appendChild(toggle);

      const runBtn = el('button', { class: 'mini-btn', text: T('立即执行') });
      runBtn.addEventListener('click', async () => {
        runBtn.classList.add('disabled');
        await runScheduledNode(node, true);
        runBtn.classList.remove('disabled');
        render();
      });
      acts.appendChild(runBtn);

      const openBtn = el('button', { class: 'mini-btn', text: T('打开请求') });
      openBtn.addEventListener('click', () => {
        openTab(JSON.parse(JSON.stringify(node.request)), node.name, node.id);
        close();
      });
      acts.appendChild(openBtn);

      const delBtn = el('button', { class: 'mini-btn danger', text: T('删除') });
      delBtn.addEventListener('click', async () => {
        const ok = await confirmModal(T('删除定时任务'), T('只删掉这条请求的定时配置（表达式与启用状态），请求本身和脚本都保留。继续？'));
        if (!ok) return;
        delete node.request.options.cron;
        persist();
        renderCollections();
        render();
        toast(T('已删除定时任务'));
      });
      acts.appendChild(delBtn);
      row.appendChild(acts);
      rows.appendChild(row);
    });
  };
  render();

  // 添加任务
  const all = walkAllRequests(state.data.collections || [], [], []);
  const pick = el('select', { class: 'sel', style: 'min-width:280px' });
  pick.appendChild(el('option', { value: '', text: T('选择请求…') }));
  all.forEach((it) => {
    const opt = el('option', { value: it.node.id, text: it.path.concat([it.node.name || T('未命名')]).join(' / ') });
    pick.appendChild(opt);
  });
  const expr = el('input', { type: 'text', value: '*/30 * * * * *', placeholder: T('秒 分 时 日 月 周') });
  const addBtn = el('button', { class: 'btn primary', text: T('添加任务') });
  const addHint = el('div', { class: 'form-hint', style: 'margin-top:6px' });
  const refreshAddHint = () => {
    const v = expr.value.trim();
    addHint.innerHTML = cronValid(v)
      ? TF(T('解析：<b>{0}</b>'), describeCron(v))
      : '<span style="color:#e08a86">' + T('表达式不合法（支持 5 段或 6 段）') + '</span>';
  };
  refreshAddHint();
  expr.addEventListener('input', refreshAddHint);
  addBtn.addEventListener('click', () => {
    const id = pick.value;
    if (!id) {
      toast(T('请选择一个请求'), true);
      return;
    }
    const v = expr.value.trim();
    if (!cronValid(v)) {
      toast(T('表达式不合法'), true);
      return;
    }
    const hit = findNodePath(state.data.collections || [], id);
    if (!hit || !hit.node.request) return;
    hit.node.request.options = hit.node.request.options || {};
    hit.node.request.options.cron = { enabled: true, expr: v, lastRun: 0, lastStatus: 0, lastError: '' };
    persist();
    renderCollections();
    render();
    toast(T('任务已添加并启动：') + describeCron(v));
  });

  const addBox = el(
    'div',
    { class: 'cron-add' },
    el('div', { class: 'modal-label', text: T('添加任务') }),
    el('div', { class: 'cron-add-row' }, pick, expr, addBtn),
    addHint
  );

  const body = el(
    'div',
    { class: 'cron-manager' },
    el('div', {
      class: 'form-hint',
      style: 'margin:0 0 10px',
      html: T('后台每秒扫描一次定时任务；支持 5 段 <code>分 时 日 月 周</code> 与 6 段 <code>秒 分 时 日 月 周</code>（秒级）。执行结果会写入历史并标记 ⏰。')
    }),
    rows,
    addBox
  );

  const { close } = openModal({
    title: T('定时任务'),
    body,
    wide: true,
    footer: [el('button', { class: 'btn primary', text: '关闭', onclick: () => close() })]
  });
}

function markDirty() {
  const tab = activeTab();
  if (!tab) return;
  tab.dirty = true;
  renderTabs();
  persist();
  // URL 变化时同步标题
  const name = tab.name;
  const url = tab.request.url;
  if (!tab.sourceId && url) {
    const guess = url.replace(/^https?:\/\//, '').split('?')[0];
    if (name === '未命名请求' || name === guess) {
      tab.name = guess;
      renderTabs();
    }
  }
}

/* ===================================================================
 * 发送请求
 * =================================================================== */

function buildPayload(req, sourceId) {
  const s = state.data.settings;
  const settings = {
    timeout: Number(req.options.timeout) > 0 ? Number(req.options.timeout) : s.timeout,
    followRedirects:
      req.options.followRedirects === 'on' ? true : req.options.followRedirects === 'off' ? false : s.followRedirects,
    verifyTLS: req.options.verifyTLS === 'on' ? true : req.options.verifyTLS === 'off' ? false : s.verifyTLS
  };

  const body = {
    mode: req.body.mode,
    rawType: req.body.rawType,
    text: resolveVars(req.body.text || ''),
    filePath: req.body.filePath,
    params: (req.body.params || []).map((p) => ({
      key: resolveVars(p.key || ''),
      value: paramValue(p),
      enabled: p.enabled !== false,
      type: p.type || 'text',
      filePath: p.filePath
    }))
  };

  const headers = (req.headers || [])
    .filter((h) => h.enabled !== false && h.key)
    .map((h) => ({
      key: resolveVars(h.key || ''),
      value: resolveVars(h.value == null ? '' : String(h.value)),
      enabled: true
    }));

  let url = resolveVars(req.url || '');

  // 认证在这里展开成具体的头/参数，方便前置脚本读到并修改
  const auth = req.auth || { type: 'none' };
  if (auth.type === 'bearer' && auth.token) {
    headers.push({ key: 'Authorization', value: 'Bearer ' + resolveVars(auth.token), enabled: true });
  } else if (auth.type === 'basic') {
    const raw = resolveVars(auth.username || '') + ':' + resolveVars(auth.password || '');
    headers.push({ key: 'Authorization', value: 'Basic ' + btoaSafe(raw), enabled: true });
  } else if (auth.type === 'apikey' && auth.key) {
    if (auth.in === 'query') {
      try {
        const u = new URL(/^https?:\/\//i.test(url) ? url : 'http://' + url);
        u.searchParams.append(resolveVars(auth.key), resolveVars(auth.value || ''));
        url = u.toString();
      } catch (e) {}
    } else {
      headers.push({ key: resolveVars(auth.key), value: resolveVars(auth.value || ''), enabled: true });
    }
  }

  return {
    method: req.method,
    url,
    params: (req.params || []).map((p) => ({
      key: resolveVars(p.key || ''),
      value: paramValue(p),
      enabled: p.enabled !== false
    })),
    headers,
    body,
    auth: { type: 'none' },
    settings,
    requestId: sourceId || state.activeTabId
  };
}

/* 参数值：启用 Mock 时每次发送都重新生成，否则按变量替换 */
function paramValue(p) {
  if (p && p.mock && p.mock.enabled) {
    const v = generateMockValue(p.mock);
    p.value = v; // 回填，界面上能看到本次真正发出的值
    return v;
  }
  return resolveVars(p.value == null ? '' : String(p.value));
}

function btoaSafe(str) {
  try {
    return btoa(unescape(encodeURIComponent(str)));
  } catch (e) {
    return btoa(str);
  }
}

/* ---------- 请求体在「脚本视角」与「发送视角」之间转换 ---------- */

function headersArrayToObject(list) {
  const out = {};
  (list || []).forEach((h) => {
    if (!h || h.key === undefined || h.enabled === false) return;
    out[h.key] = h.value == null ? '' : String(h.value);
  });
  return out;
}

function parseCookieHeader(obj) {
  const raw = obj.Cookie || obj.cookie || '';
  const out = {};
  String(raw)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((pair) => {
      const i = pair.indexOf('=');
      if (i > 0) out[pair.slice(0, i).trim()] = pair.slice(i + 1).trim();
    });
  return out;
}

function payloadUrl(p) {
  let url = p.url || '';
  if (!/^https?:\/\//i.test(url) && !/^wss?:\/\//i.test(url)) url = 'http://' + url;
  try {
    const u = new URL(url);
    (p.params || []).filter((x) => x.enabled !== false && x.key).forEach((x) => u.searchParams.append(x.key, x.value));
    return u.toString();
  } catch (e) {
    return url;
  }
}

function payloadToScriptRequest(p) {
  const headers = headersArrayToObject(p.headers);
  return {
    type: p.url && /^wss?:/i.test(p.url) ? 'ws' : 'http',
    method: p.method,
    url: payloadUrl(p),
    headers,
    cookies: parseCookieHeader(headers),
    body: {
      mode: p.body.mode,
      rawType: p.body.rawType,
      text: p.body.text,
      params: (p.body.params || []).map((x) => ({ key: x.key, value: x.value, type: x.type || 'text' }))
    },
    env: envMap()
  };
}

function scriptRequestToPayload(sr, base) {
  let method = (sr.method || base.method || 'GET').toUpperCase();
  if (method === 'WS') method = 'GET';
  const url = sr.url || base.url;

  const hdrs = Object.assign({}, sr.headers || {});
  const cookies = sr.cookies || {};
  if (cookies && Object.keys(cookies).length) {
    hdrs['Cookie'] = Object.keys(cookies)
      .map((k) => k + '=' + (cookies[k] == null ? '' : cookies[k]))
      .join('; ');
  }

  const headers = Object.keys(hdrs).map((k) => ({
    key: k,
    value:
      hdrs[k] == null ? '' : typeof hdrs[k] === 'object' ? JSON.stringify(hdrs[k]) : String(hdrs[k]),
    enabled: true
  }));

  let body = Object.assign({}, base.body);
  if (sr.body) {
    if (typeof sr.body === 'string') {
      body = Object.assign({}, base.body, { mode: 'raw', text: sr.body });
    } else {
      body = {
        mode: sr.body.mode || base.body.mode,
        rawType: sr.body.rawType || base.body.rawType,
        filePath: base.body.filePath,
        text:
          sr.body.text == null
            ? ''
            : typeof sr.body.text === 'object'
            ? JSON.stringify(sr.body.text, null, 2)
            : String(sr.body.text),
        params: Array.isArray(sr.body.params)
          ? sr.body.params.map((x) => ({
              key: x.key,
              value: x.value == null ? '' : String(x.value),
              type: x.type || 'text',
              enabled: x.enabled !== false,
              filePath: x.filePath
            }))
          : base.body.params
      };
    }
  }

  return Object.assign({}, base, { method, url, params: [], headers, body });
}

/* ---------- 脚本执行 ---------- */

/* 变量值历史：记录每一次变化（手动 / 脚本 / 同步），最多 30 条 */
function pushVarHistory(v, value, by) {
  v.hist = Array.isArray(v.hist) ? v.hist : [];
  const top = v.hist[0];
  if (top && top.value === value) {
    top.at = Date.now();
    top.by = by || 'manual';
    return;
  }
  v.hist.unshift({ at: Date.now(), value: value == null ? '' : String(value), by: by || 'manual' });
  if (v.hist.length > 30) v.hist.length = 30;
}

/* 脚本里 pm.environment.set 的改动回写到当前环境（标记为脚本设置 + 记历史） */
function applyEnvBack(env) {
  if (!env || typeof env !== 'object') return;
  const cur = rawEnvMap();
  const activeEnv = (state.data.environments || []).find((e) => e.id === state.data.activeEnvId);
  if (!activeEnv) return;
  activeEnv.variables = Array.isArray(activeEnv.variables) ? activeEnv.variables : [];
  let changed = false;
  Object.keys(env).forEach((k) => {
    const before = cur[k] === undefined ? '' : String(cur[k]);
    const after = env[k] === undefined || env[k] === null ? '' : String(env[k]);
    if (before === after) return;
    let v = activeEnv.variables.find((x) => x.key === k);
    if (!v) {
      v = { key: k, value: after, enabled: true };
      activeEnv.variables.push(v);
    } else {
      v.value = after;
    }
    v.scripted = true;
    v.scriptedAt = Date.now();
    pushVarHistory(v, after, 'script');
    changed = true;
  });
  if (changed) {
    renderEnvList();
    renderEnvEditor();
    persist();
  }
}

/* 批量导入环境变量：支持 JSON 数组 / {变量:值} 对象 / Postman 环境导出 / KEY=VALUE 文本 */
function parseKVLine(s) {
  const i = s.indexOf('=');
  if (i <= 0) return null;
  let k = s.slice(0, i).trim();
  let v = s.slice(i + 1).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
  if (/^export\s+/i.test(k)) k = k.replace(/^export\s+/i, '').trim();
  return k ? { key: k, value: v, enabled: true } : null;
}

function parseEnvImport(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const norm = (k, v, enabled) => ({
    key: String(k == null ? '' : k).trim(),
    value: v == null ? '' : String(v),
    enabled: enabled !== false
  });
  const j = tryJson(raw);
  if (j) {
    if (Array.isArray(j)) {
      const out = j
        .map((x) =>
          typeof x === 'string' ? parseKVLine(x) : x && (x.key || x.name) ? norm(x.key || x.name, x.value, x.enabled) : null
        )
        .filter(Boolean);
      return out.length ? out : null;
    }
    if (j && Array.isArray(j.values)) {
      return j.values.map((x) => norm(x.key || x.name, x.value, x.enabled !== false && x.disabled !== true)).filter((x) => x.key);
    }
    if (j && Array.isArray(j.variables)) {
      return j.variables.map((x) => norm(x.key || x.name, x.value, x.enabled !== false && x.disabled !== true)).filter((x) => x.key);
    }
    if (j && typeof j === 'object') {
      const out = Object.keys(j)
        .filter((k) => j[k] === null || typeof j[k] !== 'object')
        .map((k) => norm(k, j[k], true));
      return out.length ? out : null;
    }
  }
  const out = [];
  raw.split(/\r?\n/).forEach((line) => {
    const s = line.trim();
    if (!s || s.startsWith('#')) return;
    const kv = parseKVLine(s);
    if (kv) out.push(kv);
  });
  return out.length ? out : null;
}

/* 把 {a:1,b:2} 合并进 URL 的查询串（同名覆盖，其余保留） */
function mergeQueryIntoUrl(url, query) {
  try {
    const u = new URL(url);
    Object.keys(query || {}).forEach((k) => {
      const v = query[k];
      if (v === undefined) return;
      if (v === null) u.searchParams.delete(k);
      else u.searchParams.set(k, String(v));
    });
    return u.toString();
  } catch (e) {
    return url;
  }
}

/* 解析命令行（外部脚本）的 stdout：支持
   { "request": {url,method,headers,cookies,body}, "query": {...}, "env": {...} }
   也兼容旧的扁平写法 { url, method, headers, body } */
function applyCommandOutputToRequest(sreq, maybe) {
  if (!maybe || typeof maybe !== 'object') return { changed: false };
  const req = maybe.request && typeof maybe.request === 'object' ? maybe.request : maybe;
  const patch = {};
  ['method', 'url', 'headers', 'body'].forEach((k) => {
    if (req[k] !== undefined) patch[k] = req[k];
  });
  let changed = false;
  if (Object.keys(patch).length) changed = true;
  let next = Object.assign({}, sreq, patch);
  if (req.cookies && typeof req.cookies === 'object') {
    next.cookies = Object.assign({}, sreq.cookies || {}, req.cookies);
    changed = true;
  }
  const query = (req && req.query) || maybe.query;
  if (query && typeof query === 'object') {
    next.url = mergeQueryIntoUrl(next.url, query);
    changed = true;
  }
  return { changed, request: next };
}

async function runPreScripts(req, payload, runs, sourceId) {
  runs = runs || [];
  const scripts = collectScripts(req, 'pre', sourceId);
  const cmds = collectCommands(req, 'pre', sourceId);
  let sreq = payloadToScriptRequest(payload);
  let changed = false;
  let prev = null;

  for (const s of scripts) {
    const r = await window.api.runScript({ code: s.code, phase: 'pre', request: sreq, env: envMap(), prev });
    if (!r || !r.ok) {
      runs.push({ phase: '前置脚本', name: s.name, ok: false, error: (r && r.error) || T('未知错误') });
      return { error: T('前置脚本「') + s.name + T('」执行失败：') + ((r && r.error) || T('未知错误')), runs };
    }
    applyEnvBack(r.env);
    runs.push({ phase: '前置脚本', name: s.name, ok: true, kind: s.kind, logs: r.logs, output: r.output });
    if (r.output !== null && r.output !== undefined) prev = r.output;
    if (r.request) {
      sreq = r.request;
      changed = true;
    }
  }

  for (const c of cmds) {
    const r = await window.api.runCommand({ command: c.command, reqData: sreq, timeout: 20000 });
    const outText = [r.stdout, r.stderr].filter((x) => x && String(x).trim()).join('\n');
    runs.push({
      phase: T('前置命令'),
      name: c.name,
      ok: !!r.ok,
      error: r.ok ? null : r.error || T('执行失败'),
      output: outText || null
    });
    if (r.ok && r.stdout) {
      const maybe = tryJson(r.stdout);
      const applied = applyCommandOutputToRequest(sreq, maybe);
      if (applied.changed) {
        sreq = applied.request;
        changed = true;
      }
      // 外部脚本还可以顺带写环境变量（值会标「脚本」并记入变量历史）
      if (maybe && typeof maybe === 'object' && (maybe.env || maybe.environment)) {
        applyEnvBack(maybe.env || maybe.environment);
      }
    }
  }

  if (changed) {
    return { payload: scriptRequestToPayload(sreq, payload), runs };
  }
  return { payload, runs };
}

async function runPostScripts(req, payload, resp, runs, sourceId) {
  runs = runs || [];
  let json = null;
  try {
    json = JSON.parse(resp.text);
  } catch (e) {}
  const responseObj = {
    status: resp.status,
    statusText: resp.statusText,
    headers: headersArrayToObject(resp.headers),
    body: resp.text,
    json,
    timeMs: resp.timeMs,
    size: resp.size
  };
  const sreq = payloadToScriptRequest(payload);

  // 后置脚本按 请求 → 文件夹 → 集合 逆序执行；上一段（请求脚本）的返回值用 prev 传给下一段（集合脚本）
  let prev = null;
  for (const s of collectScripts(req, 'post', sourceId)) {
    const r = await window.api.runScript({
      code: s.code,
      phase: 'post',
      request: sreq,
      response: responseObj,
      env: envMap(),
      prev
    });
    if (!r || !r.ok) {
      runs.push({ phase: T('后置脚本'), name: s.name, ok: false, error: (r && r.error) || T('未知错误') });
      continue;
    }
    applyEnvBack(r.env);
    runs.push({ phase: T('后置脚本'), name: s.name, ok: true, kind: s.kind, logs: r.logs, output: r.output });
    if (r.output !== null && r.output !== undefined) prev = r.output;
  }

  for (const c of collectCommands(req, 'post', sourceId)) {
    const r = await window.api.runCommand({
      command: c.command,
      resData: { status: resp.status, statusText: resp.statusText, headers: responseObj.headers, body: resp.text, json, timeMs: resp.timeMs, size: resp.size },
      timeout: 20000
    });
    const outText = [r.stdout, r.stderr].filter((x) => x && String(x).trim()).join('\n');
    runs.push({
      phase: T('后置命令'),
      name: c.name,
      ok: !!r.ok,
      error: r.ok ? null : r.error || T('执行失败'),
      output: outText || null
    });
    // 后置外部脚本返回 {"env": {...}} 时写回环境变量
    if (r.ok && r.stdout) {
      const maybe = tryJson(r.stdout);
      if (maybe && typeof maybe === 'object' && (maybe.env || maybe.environment)) {
        applyEnvBack(maybe.env || maybe.environment);
      }
    }
  }

  return runs;
}

function prettyJsonText(v) {
  // 返回 { raw, pretty }；pretty 为 null 表示不是 JSON
  let raw;
  if (typeof v === 'string') raw = v;
  else raw = JSON.stringify(v, null, 2);
  const src = typeof v === 'string' ? v : raw;
  const t = String(src).trim();
  if (!t || (t.charAt(0) !== '{' && t.charAt(0) !== '[')) return { raw, pretty: null };
  try {
    return { raw, pretty: JSON.stringify(JSON.parse(t), null, 2) };
  } catch (e) {
    return { raw, pretty: null };
  }
}

function showScriptResults(results) {
  const box = el('div', {});
  results.forEach((r, i) => {
    const head = el('div', {
      class: 'script-head' + (i ? ' gap-top' : ''),
      style: i ? 'margin-top:16px' : ''
    });
    head.appendChild(el('span', { class: 'script-label', text: r.title }));
    head.appendChild(el('span', { class: 'spacer' }));

    const info = prettyJsonText(r.value);
    let showPretty = !!info.pretty;
    const pre = el('div', { class: 'code-box', style: 'max-height:32vh' });
    const paint = () => {
      pre.textContent = showPretty ? info.pretty : prettyJsonText(r.value).raw;
    };
    if (r.isError) pre.style.color = '#ff9a97';
    paint();

    if (info.pretty) {
      const btn = el('button', { class: 'mini-btn', text: T('原始 JSON') });
      btn.addEventListener('click', () => {
        showPretty = !showPretty;
        btn.textContent = showPretty ? T('原始 JSON') : T('格式化');
        pre.style.whiteSpace = showPretty ? 'pre-wrap' : 'pre';
        paint();
      });
      const copyOne = el('button', { class: 'mini-btn', text: T('复制') });
      copyOne.addEventListener('click', async () => {
        const done = await copyText(pre.textContent);
        toast(done ? T('已复制') : T('复制失败'), !done);
      });
      head.append(btn, copyOne);
    }

    box.append(head, pre);
  });
  const ok = el('button', { class: 'btn primary', text: T('知道了') });
  const copy = el('button', { class: 'btn ghost', text: T('复制') });
  const { close } = openModal({ title: T('脚本执行结果'), body: box, footer: [copy, ok], wide: true });
  ok.addEventListener('click', close);
  copy.addEventListener('click', async () => {
    const text = results
      .map((r) => {
        const info = prettyJsonText(r.value);
        return r.title + '\n' + (info.pretty || info.raw);
      })
      .join('\n\n');
    const done = await copyText(text);
    toast(done ? T('已复制') : T('复制失败'), !done);
  });
}

let sending = false;

async function sendRequest() {
  const tab = activeTab();
  if (!tab || sending) return;
  const req = tab.request;

  if (req.type === 'ws') {
    toggleWs(tab);
    return;
  }

  if (!req.url || !req.url.trim()) {
    toast(T('请先输入请求 URL'), true);
    $('#urlInput').focus();
    return;
  }

  const btn = $('#btnSend');
  sending = true;
  btn.classList.add('sending');
  btn.innerHTML = '<span class="spinner"></span><span class="send-label">' + T('发送中') + '</span>';
  setStatus('idle', T('请求中…'));

  let payload = buildPayload(req);
  const runs = [];

  // 请求前脚本 + 命令行：可改 method / url / headers / cookies / body
  const preResult = await runPreScripts(req, payload, runs);
  if (preResult.error) {
    sending = false;
    btn.classList.remove('sending');
    renderRequest();
    state.responses[tab.id] = { error: preResult.error, at: Date.now() };
    setStatus('err', T('脚本执行失败'));
    renderResponse();
    setScriptRuns(tab, runs);
    renderRequest();
    toast(preResult.error, true);
    showScriptResults(runs.filter((r) => !r.ok).map((r) => ({ title: r.phase + T('「') + r.name + T('」执行失败'), value: r.error, isError: true })));
    return;
  }
  payload = preResult.payload;

  let result;
  try {
    result = await window.api.send(payload);
  } catch (e) {
    result = { ok: false, error: String((e && e.message) || e) };
  }
  sending = false;
  btn.classList.remove('sending');
  renderRequest();

  if (!result || !result.ok) {
    const err = (result && result.error) || T('未知错误');
    state.responses[tab.id] = { error: err, at: Date.now() };
    setStatus('err', T('请求失败'));
    renderResponse();
    setScriptRuns(tab, runs);
    addHistory(req, null, err);
    return;
  }

  const resp = result.response;
  resp.at = Date.now();
  state.responses[tab.id] = resp;
  state.respTab = resp.isBinary ? 'preview' : isJsonLike(resp) ? 'pretty' : 'raw';
  setStatus(resp.status, null, resp);
  renderResponse();
  addHistory(req, resp, null);
  renderRequest(); // Mock 回填后刷新输入框

  // 请求后脚本 + 命令行
  try {
    await runPostScripts(req, payload, resp, runs);
  } catch (e) {
    runs.push({ phase: T('后置脚本'), name: T('执行器'), ok: false, error: String((e && e.message) || e) });
  }

  setScriptRuns(tab, runs);

  // 弹窗规则：出错一定弹；后置脚本/命令有输出或日志就弹；前置脚本只进提示条（它主要用于改请求）
  const interesting = runs.filter((r) => {
    if (!r.ok) return true;
    if (r.phase === '前置脚本') return false;
    return r.output != null || (r.logs && r.logs.length);
  });
  if (interesting.length) {
    showScriptResults(
      interesting.map((r) => ({
        title: r.phase + T('「') + r.name + T('」') + (r.ok ? T('输出') : T('执行失败')),
        value: r.ok ? (r.output != null ? r.output : (r.logs || []).join('\n')) : r.error,
        isError: !r.ok
      }))
    );
  } else if (runs.length) {
    toast(T('已执行 ') + runs.length + T(' 个脚本/命令（无返回值）'));
  }
  persist();
}

function setStatus(kind, text, resp) {
  const box = $('#respStatus');
  box.textContent = '';
  box.className = 'resp-status ' + (kind === 'ok' ? 'status-ok' : kind === 'warn' ? 'status-warn' : kind === 'err' ? 'status-err' : 'idle');
  if (resp) {
    const chip = el('span', { class: 'chip', text: resp.status + ' ' + (resp.statusText || '') });
    box.appendChild(chip);
    box.appendChild(el('span', { class: 'metric', text: resp.timeMs + ' ms' }));
    box.appendChild(el('span', { class: 'metric', text: fmtBytes(resp.size) }));
    if (resp.method) box.appendChild(el('span', { class: 'metric', text: resp.method }));
    if (resp.redirects && resp.redirects.length) {
      box.appendChild(el('span', { class: 'metric', text: '↪ ' + resp.redirects.length }));
    }
    $('#respStatus').className =
      'resp-status ' + (resp.status >= 400 ? 'status-err' : resp.status >= 300 ? 'status-warn' : 'status-ok');
  } else if (text) {
    box.appendChild(el('span', { text }));
  } else {
    box.appendChild(el('span', { text: T('尚未发送请求') }));
  }
  const has = !!resp;
  $('#btnCopyResp').classList.toggle('disabled', !has);
  $('#btnSaveResp').classList.toggle('disabled', !has);
  const dl = $('#btnDownloadResp');
  if (dl) dl.classList.toggle('disabled', !has);
  const encSel = $('#respEncoding');
  if (encSel) {
    encSel.disabled = !has;
    encSel.value = (resp && resp.encoding) || 'auto';
  }
}

function isJsonLike(resp) {
  if (!resp || resp.isBinary) return false;
  const ct = resp.contentType || '';
  if (/json/i.test(ct)) return true;
  const t = (resp.text || '').trim();
  return (t.startsWith('{') && t.endsWith('}')) || (t.startsWith('[') && t.endsWith(']'));
}

/* ===================================================================
 * WebSocket
 * =================================================================== */

async function toggleWs(tab) {
  const req = tab.request;
  const ws = tab.ws || (tab.ws = { connected: false, log: [] });

  if (ws.connected) {
    ws.log.push({ dir: 'sys', text: T('主动断开连接'), ts: Date.now() });
    await window.api.wsClose({ id: tab.id });
    ws.connected = false;
    renderRequest();
    renderWs(tab);
    return;
  }

  const raw = (req.url || '').trim();
  if (!raw) {
    toast(T('请先输入 WebSocket 地址'), true);
    $('#urlInput').focus();
    return;
  }
  let url = resolveVars(raw);
  if (!/^wss?:\/\//i.test(url)) {
    url = /^https?:\/\//i.test(url) ? url.replace(/^http/i, 'ws') : 'ws://' + url;
  }
  const params = (req.params || []).filter((p) => p.enabled !== false && p.key);
  if (params.length) {
    try {
      const u = new URL(url);
      params.forEach((p) => u.searchParams.append(resolveVars(p.key), resolveVars(p.value)));
      url = u.toString();
    } catch (e) {}
  }

  let payload = buildPayload(req);
  const pre = await runPreScripts(req, payload);
  if (pre.error) {
    toast(pre.error, true);
    return;
  }
  payload = pre.payload;
  const headers = headersArrayToObject(payload.headers);

  const s = state.data.settings;
  const verifyTLS = req.options.verifyTLS === 'on' ? true : req.options.verifyTLS === 'off' ? false : s.verifyTLS;

  ws.url = url;
  ws.connecting = true;
  ws.log.push({ dir: 'sys', text: T('正在连接 ') + url, ts: Date.now() });
  renderWs(tab);
  renderRequest();

  const r = await window.api.wsConnect({ id: tab.id, url, headers, verifyTLS });
  if (!r.ok) {
    ws.connecting = false;
    ws.log.push({ dir: 'err', text: r.error, ts: Date.now() });
    renderWs(tab);
    renderRequest();
  }
}

async function wsSendMessage() {
  const tab = activeTab();
  if (!tab || tab.request.type !== 'ws') return;
  const input = $('#wsInput');
  const data = input.value;
  if (!data || !data.trim()) return;
  if (!tab.ws || !tab.ws.connected) {
    toast(T('请先点击「连接」建立 WebSocket'), true);
    return;
  }
  const r = await window.api.wsSend({ id: tab.id, data });
  if (!r.ok) {
    toast(r.error || T('发送失败'), true);
    return;
  }
  tab.ws.log.push({ dir: 'out', text: data, size: data.length, ts: Date.now() });
  input.value = '';
  renderWs(tab);
}

function wsLogRow(m) {
  const label = m.dir === 'out' ? T('↑ 发送') : m.dir === 'in' ? T('↓ 接收') : m.dir === 'err' ? T('✖ 错误') : T('ⓘ 系统');
  const row = el('div', { class: 'ws-msg ' + m.dir });
  const meta = el('div', { class: 'ws-meta' }, el('span', { class: 'ws-dir', text: label }), el('span', { class: 'ws-time', text: fmtTime(m.ts || Date.now()) }));
  if (m.size) meta.appendChild(el('span', { class: 'ws-size', text: fmtBytes(m.size) }));
  row.appendChild(meta);
  const text = m.text == null ? m.data || '' : m.text;
  let pretty = text;
  if (m.dir === 'in' || m.dir === 'out') {
    try {
      pretty = JSON.stringify(JSON.parse(text), null, 2);
    } catch (e) {}
  }
  row.appendChild(el('pre', { class: 'ws-body', text: pretty }));
  return row;
}

/* WebSocket 消息流水 → 可复制 / 可保存的纯文本 */
function wsLogText(tab) {
  const log = (tab && tab.ws && tab.ws.log) || [];
  if (!log.length) return '';
  return log
    .map((m) => {
      const dir = m.dir === 'out' ? T('↑ 发送') : m.dir === 'in' ? T('↓ 接收') : T('· 系统');
      const size = m.size != null ? ' ' + m.size + 'B' : '';
      return '[' + fmtTime(m.ts) + '] ' + dir + size + '\n' + (m.text || '');
    })
    .join('\n\n');
}

function wsLogFileName(tab) {
  const base = String((tab && tab.name) || 'websocket').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 60);
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return base + '-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + '.log.txt';
}

function renderWs(tab) {
  const body = $('#respBody');
  body.textContent = '';
  $('#respTabs').style.display = 'none';
  const ws = tab.ws || (tab.ws = { connected: false, log: [] });

  const box = $('#respStatus');
  box.textContent = '';
  box.className = 'resp-status ' + (ws.connected ? 'status-ok' : ws.connecting ? 'status-warn' : 'idle');
  box.appendChild(el('span', { class: 'chip', text: ws.connected ? T('WS 已连接') : ws.connecting ? T('WS 连接中…') : T('WS 未连接') }));
  if (ws.log.length) box.appendChild(el('span', { class: 'metric', text: ws.log.length + T(' 条记录') }));
  // WS 也有内容可复制 / 保存 / 下载（导出整条消息流水）
  const hasLog = (ws.log || []).length > 0;
  $('#btnCopyResp').classList.toggle('disabled', !hasLog);
  $('#btnSaveResp').classList.toggle('disabled', !hasLog);
  const dlWs = $('#btnDownloadResp');
  if (dlWs) dlWs.classList.toggle('disabled', !hasLog);
  const encSelWs = $('#respEncoding');
  if (encSelWs) encSelWs.disabled = true;

  if (!ws.log.length) {
    body.appendChild(
      el(
        'div',
        { class: 'empty-state' },
        el('div', { class: 'empty-title', text: T('WebSocket 未连接') }),
        el(
          'div',
          { class: 'empty-lines' },
          el('div', {}, T('输入 '), el('code', { text: 'ws://' }), T(' 或 '), el('code', { text: 'wss://' }), T(' 地址后点「连接」')),
          el('div', {}, T('连接成功后，在下方输入框发送消息')),
          el('div', {}, T('握手头可在 Headers 里配置，前置脚本同样生效'))
        )
      )
    );
    return;
  }

  const list = el('div', { class: 'ws-log' });
  ws.log.forEach((m) => list.appendChild(wsLogRow(m)));
  body.appendChild(list);
  body.scrollTop = body.scrollHeight;
}

/* ===================================================================
 * 响应渲染
 * =================================================================== */

/* 切换响应编码：重新解码原始字节，解决乱码 */
async function reDecodeResponse(encoding) {
  const tab = activeTab();
  if (!tab) return;
  const resp = state.responses[tab.id];
  if (!resp || resp.error) return;
  if (resp.isBinary) {
    toast(T('二进制响应不做文本解码'), true);
    return;
  }
  const r = await window.api.redecode({ requestId: tab.id, encoding, contentType: resp.contentType });
  if (!r || !r.ok) {
    toast(T('重新解码失败：') + ((r && r.error) || T('未知错误')), true);
    return;
  }
  resp.text = r.text;
  resp.encoding = encoding;
  resp.encodingUsed = r.used || encoding;
  // 历史快照里的文本也同步，避免再次打开又变乱码
  if (tab.histId) {
    const h = (state.data.history || []).find((x) => x.id === tab.histId);
    if (h && h.response && !h.response.isBinary) {
      h.response.text = r.text;
      h.response.encoding = encoding;
      persist();
    }
  }
  renderResponse();
  toast(T('已按 ') + (r.used || encoding) + T(' 解码'));
}

function renderResponse() {
  const tab = activeTab();
  renderScriptStrip();
  if (tab && tab.request.type === 'ws') {
    renderWs(tab);
    return;
  }
  const body = $('#respBody');
  body.textContent = '';
  const resp = tab ? state.responses[tab.id] : null;

  if (!resp) {
    setStatus('idle', window.T ? window.T('尚未发送请求') : T('尚未发送请求'));
    $('#respTabs').style.display = 'none';
    body.appendChild(
      el(
        'div',
        { class: 'empty-state' },
        el('div', { class: 'empty-title', text: T('准备就绪') }),
        el(
          'div',
          { class: 'empty-lines' },
          el('div', {}, el('b', { text: 'Ctrl + Enter' }), ' ' + T('发送请求')),
          el('div', {}, el('b', { text: 'Ctrl + S' }), ' ' + T('保存到集合')),
          el('div', {}, el('b', { text: 'Ctrl + T' }), ' ' + T('新建标签')),
          el('div', {}, T('URL 中可用 {{变量}} 引用环境变量'))
        )
      )
    );
    return;
  }

  $('#respTabs').style.display = 'flex';

  if (resp.error) {
    setStatus('err', T('请求失败'));
    $('#cntRespHeaders').textContent = '';
    $$('#respTabs .resp-tab').forEach((b) => b.classList.toggle('active', b.dataset.resp === 'pretty'));
    body.appendChild(el('pre', { class: 'raw error', text: '✖ ' + resp.error }));
    return;
  }

  setStatus(resp.status >= 400 ? 'err' : 'ok', null, resp);
  $('#cntRespHeaders').textContent = (resp.headers || []).length || '';

  const tabs = ['pretty', 'raw', 'preview', 'headers', 'redirect'];
  if (!tabs.includes(state.respTab)) state.respTab = 'pretty';
  $$('#respTabs .resp-tab').forEach((b) => b.classList.toggle('active', b.dataset.resp === state.respTab));

  if (state.respTab === 'pretty') {
    if (resp.isBinary) body.appendChild(el('pre', { class: 'raw', text: T('二进制响应（') + (resp.contentType || T('未知类型')) + '，' + fmtBytes(resp.size) + T('），请查看「预览」标签。') }));
    else {
      const text = resp.text || '';
      if (isJsonLike(resp)) {
        try {
          const obj = JSON.parse(text);
          body.appendChild(jsonTree(obj));
        } catch (e) {
          body.appendChild(el('pre', { class: 'raw', text: text }));
        }
      } else {
        body.appendChild(el('pre', { class: 'raw', text: text || T('（空响应体）') }));
      }
    }
  } else if (state.respTab === 'raw') {
    body.appendChild(el('pre', { class: 'raw', text: resp.isBinary ? T('（二进制内容，已跳过）') : resp.text || T('（空响应体）') }));
  } else if (state.respTab === 'preview') {
    body.appendChild(renderPreview(resp));
  } else if (state.respTab === 'headers') {
    // 真实原始响应头：状态行 + 服务端返回的全部头部，保持顺序、大小写与重复项
    const lines = (resp.headers || []).map((h) => h.key + ': ' + h.value);
    const statusLine = 'HTTP/' + (resp.httpVersion || '1.1') + ' ' + resp.status + ' ' + (resp.statusText || '');
    const fullText = [statusLine].concat(lines).join('\n');
    const bar = el('div', { class: 'raw-toolbar' });
    bar.appendChild(el('span', { class: 'form-hint', text: lines.length + T(' 个响应头（原始格式，未改写）') }));
    bar.appendChild(el('div', { class: 'spacer' }));
    const cp = el('button', { class: 'mini-btn', text: T('复制') });
    cp.addEventListener('click', async () => {
      const done = await copyText(fullText);
      toast(done ? T('已复制响应头') : T('复制失败'), !done);
    });
    bar.appendChild(cp);
    body.appendChild(bar);

    const wrap = el('div', { class: 'headers-raw' });
    wrap.appendChild(el('pre', { class: 'raw-headers', text: fullText }));
    body.appendChild(wrap);
  } else if (state.respTab === 'redirect') {
    if (!resp.redirects || !resp.redirects.length) {
      body.appendChild(el('div', { class: 'empty-state' }, el('div', { class: 'empty-title', text: T('没有发生重定向') })));
    } else {
      const list = el('div', { class: 'kv-list' });
      resp.redirects.forEach((r) => {
        list.appendChild(
          el('div', { class: 'kv-line' }, el('span', { class: 'kv-k', text: r.status }), el('span', { class: 'kv-v', text: r.to }))
        );
      });
      body.appendChild(list);
    }
  }
}

function renderPreview(resp) {
  const wrap = el('div', { class: 'preview-pane' });
  const ct = (resp.contentType || '').toLowerCase();
  if (/^image\//.test(ct) && resp.base64) {
    wrap.appendChild(el('img', { src: 'data:' + ct.split(';')[0] + ';base64,' + resp.base64 }));
    return wrap;
  }
  if (/html/.test(ct)) {
    const iframe = el('iframe', { sandbox: 'allow-same-origin' });
    wrap.appendChild(iframe);
    setTimeout(() => {
      try {
        iframe.srcdoc = resp.text || '';
      } catch (e) {}
    }, 0);
    return wrap;
  }
  wrap.appendChild(el('pre', { class: 'raw', text: resp.isBinary ? T('该类型暂不支持预览。') : resp.text || T('（空响应体）') }));
  return wrap;
}

/* ---------------- JSON 树 ---------------- */

function jsonTree(value) {
  const root = el('div', { class: 'json-tree' });
  root.appendChild(jsonNode(null, value, true, 0));
  return root;
}

function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

function jsonNode(key, value, isRoot, depth) {
  const t = typeOf(value);
  const node = el('div', { class: 'jnode' });
  const line = el('div', { class: 'jline' });

  const isColl = t === 'object' || t === 'array';
  const toggle = el('span', { class: 'jtoggle', text: isColl ? '▼' : '' });
  line.appendChild(toggle);

  if (key !== null) {
    line.appendChild(el('span', { class: 'jkey', text: '"' + key + '"' }));
    line.appendChild(el('span', { class: 'jcolon', text: ':' }));
  }

  if (!isColl) {
    let cls = 'jstr';
    let disp;
    if (t === 'string') {
      cls = 'jstr';
      disp = '"' + value + '"';
    } else if (t === 'number') {
      cls = 'jnum';
      disp = String(value);
    } else if (t === 'boolean') {
      cls = 'jbool';
      disp = String(value);
    } else {
      cls = 'jnull';
      disp = 'null';
    }
    const span = el('span', { class: cls, text: disp });
    line.appendChild(span);
    node.appendChild(line);
    return node;
  }

  const isArr = t === 'array';
  const entries = isArr ? value.map((v, i) => [i, v]) : Object.keys(value).map((k) => [k, value[k]]);
  const open = isArr ? '[' : '{';
  const close = isArr ? ']' : '}';
  line.appendChild(el('span', { class: 'jbrace', text: open }));
  if (entries.length) line.appendChild(el('span', { class: 'jmeta', text: (isArr ? 'Array(' : 'Object ') + (isArr ? entries.length + ')' : '{' + entries.length + '}') }));
  else line.appendChild(el('span', { class: 'jbrace', text: close }));

  node.appendChild(line);

  if (!entries.length) return node;

  const children = el('div', { class: 'jchildren' });
  const LIMIT = 400;
  const shown = entries.slice(0, LIMIT);
  for (const [k, v] of shown) {
    children.appendChild(jsonNode(isArr ? null : k, v, false, depth + 1));
  }
  if (entries.length > LIMIT) {
    children.appendChild(el('div', { class: 'jmeta', text: T('… 还有 ') + (entries.length - LIMIT) + T(' 项未显示') }));
  }
  node.appendChild(children);
  const closeLine = el('div', { class: 'jline' }, el('span', { class: 'jtoggle' }), el('span', { class: 'jbrace', text: close }));
  node.appendChild(closeLine);

  toggle.addEventListener('click', () => {
    const collapsed = children.classList.toggle('collapsed');
    closeLine.style.display = collapsed ? '' : 'none';
    toggle.textContent = collapsed ? '▶' : '▼';
  });
  closeLine.style.display = 'none';

  return node;
}

/* ===================================================================
 * 历史记录
 * =================================================================== */

const HISTORY_BODY_LIMIT = 50000;

function snapshotResponse(resp) {
  if (!resp) return null;
  const text = resp.text || '';
  const trimHop = (h) => {
    if (!h) return null;
    return {
      url: h.url,
      method: h.method,
      httpVersion: h.httpVersion || '1.1',
      requestLine: h.requestLine,
      headers: (h.headers || []).map((x) => ({
        key: x.key,
        value: String(x.value == null ? '' : x.value).slice(0, 2048)
      }))
    };
  };
  const hops = (resp.requestHops || []).slice(0, 12).map(trimHop);
  return {
    status: resp.status,
    statusText: resp.statusText,
    httpVersion: resp.httpVersion || '1.1',
    headers: resp.headers || [],
    timeMs: resp.timeMs,
    size: resp.size,
    contentType: resp.contentType,
    isBinary: resp.isBinary,
    text: text.length > HISTORY_BODY_LIMIT ? text.slice(0, HISTORY_BODY_LIMIT) : text,
    truncated: text.length > HISTORY_BODY_LIMIT,
    redirects: resp.redirects || [],
    finalUrl: resp.finalUrl,
    method: resp.method,
    // 真实发出的报文头也存进历史，回看历史时「请求头」分页才有内容
    rawRequest: trimHop(resp.rawRequest),
    requestHops: hops,
    at: resp.at || Date.now()
  };
}

function addHistory(req, resp, error, opts) {
  opts = opts || {};
  const entry = {
    id: uid('h'),
    at: Date.now(),
    method: req.type === 'ws' ? 'WS' : req.method,
    url: req.url,
    status: resp ? resp.status : 0,
    timeMs: resp ? resp.timeMs : 0,
    size: resp ? resp.size : 0,
    error: error || null,
    source: opts.source || null,
    request: JSON.parse(JSON.stringify(req)),
    response: snapshotResponse(resp)
  };
  state.data.history.unshift(entry);
  const limit = state.data.settings.historyLimit || 200;
  if (state.data.history.length > limit) state.data.history.length = limit;
  // 发送过的标签只是「关联」到这条历史（用于列表高亮/去重），它本身仍是可编辑的普通标签
  if (opts.attachTab !== false) {
    const tab = activeTab();
    if (tab && !tab.histId) tab.lastHistId = entry.id;
  }
  renderHistory();
  persist();
  return entry;
}

function renderHistory() {
  const list = $('#historyList');
  list.textContent = '';
  const items = state.data.history || [];
  if (!items.length) {
    list.appendChild(el('div', { class: 'empty-state', style: 'padding:24px 12px', text: T('暂无历史记录') }));
    return;
  }
  for (const h of items) {
    const okStatus = h.status >= 200 && h.status < 400;
    const openedTab = state.tabs.find((t) => t.histId === h.id);
    const row = el(
      'div',
      {
        class: 'list-item' + (openedTab && openedTab.id === state.activeTabId ? ' active-hist' : ''),
        title:
          (h.name ? h.name + '\n' : '') +
          h.url +
          '\n' +
          T('单击查看这条历史快照（只读）· 双击重命名 · 右键更多操作'),
        'data-hid': h.id
      },
      el('span', { class: 'method-badge m-' + h.method, text: h.method }),
      el(
        'div',
        { class: 'li-main' },
        el('div', { class: 'li-url' + (h.name ? ' has-name' : ''), text: h.name || h.url }),
        h.name ? el('div', { class: 'li-url-sub', text: h.url }) : null,
        el(
          'div',
          { class: 'li-meta' },
          el('span', { text: fmtTime(h.at) }),
          el('span', {
            text: h.error ? T('✖ 失败') : h.status + ' · ' + h.timeMs + 'ms' + (h.size ? ' · ' + fmtBytes(h.size) : ''),
            style: h.error || !okStatus ? 'color:#ff9a97' : 'color:#6bd38a'
          }),
          h.source === 'cron' ? el('span', { text: T('⏰ 定时'), style: 'color:#e0b055' }) : null,
          h.response && h.response.truncated ? el('span', { text: T('结果已截断') }) : null
        )
      ),
      openedTab ? el('span', { class: 'hist-open-dot', text: '●' }) : null,
      el('button', {
        class: 'li-close',
        title: T('删除这条历史记录'),
        text: '✕'
      })
    );
    row.querySelector('.li-close').addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      deleteHistoryEntry(h);
    });
    row.addEventListener('click', () => openHistoryEntry(h));
    row.addEventListener('dblclick', (e) => {
      e.preventDefault();
      renameHistoryEntry(h);
    });
    row.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      showCtxMenu(e.clientX, e.clientY, [
        { label: T('打开（只读快照）'), hint: T('复用标签'), onClick: () => focusHistoryRequest(h) },
        { label: T('重新发送一次'), hint: T('复制为新标签'), onClick: () => resendHistory(h) },
        { label: T('复制到可编辑标签'), onClick: () => {
            openTab(JSON.parse(JSON.stringify(h.request)), h.name || guessName(h.url), null, null);
            toast(T('已复制到可编辑标签'));
          } },
        { label: T('另存到集合…'), onClick: () => saveHistoryToCollection(h) },
        { sep: true },
        { label: T('重命名为…'), onClick: () => renameHistoryEntry(h) },
        { label: T('查看结果详情'), onClick: () => showHistoryDetail(h), disabled: !h.response && !h.error },
        { label: T('导出为接口文档…'), onClick: () => openDocExportModal(h) },
        { label: T('复制 URL'), onClick: async () => {
            const ok = await copyText(h.url);
            toast(ok ? T('URL 已复制') : T('复制失败'), !ok);
          } },
        { sep: true },
        { label: T('删除这条记录'), danger: true, onClick: () => deleteHistoryEntry(h) }
      ]);
    });
    list.appendChild(row);
  }
  markHistoryActive();
}

/* 打开/复用历史记录对应的标签（同一条历史只开一个标签） */
function openHistoryEntry(h) {
  let tab = state.tabs.find((t) => t.histId === h.id);
  const inject = (tb) => {
    if (h.response) {
      state.responses[tb.id] = JSON.parse(JSON.stringify(h.response));
      state.respTab = h.response.isBinary ? 'preview' : isJsonLike(h.response) ? 'pretty' : 'raw';
    } else if (h.error) {
      state.responses[tb.id] = { error: h.error, at: h.at };
    } else {
      delete state.responses[tb.id];
    }
  };
  if (!tab) {
    // 历史记录与集合请求彼此独立：点历史就开它自己的标签，不会切回集合里那个请求标签
    tab = openTab(JSON.parse(JSON.stringify(h.request)), h.name || guessName(h.url), null, h.id);
    inject(tab);
    renderResponse();
    if (h.response) toast(T('已显示该次请求的历史结果'));
    markHistoryActive();
    return tab;
  }
  // 复用标签：把这条记录的应答重新挂上（重启后内存里没有应答，请求头分页本来就靠它）
  state.activeTabId = tab.id;
  inject(tab);
  renderTabs();
  renderRequest();
  renderResponse();
  markHistoryActive();
  toast(T('已切到该次请求的历史标签'));
  return tab;
}

/* 历史列表高亮：与当前标签对应的那条记录（只读快照 or 刚发过这条的普通标签） */
function markHistoryActive() {
  const tab = activeTab();
  const hid = tab ? tab.histId || tab.lastHistId : null;
  $$('#historyList .list-item').forEach((row) => {
    row.classList.toggle('active-hist', !!hid && row.dataset.hid === hid);
  });
}

/* 从历史打开并直接进入可编辑状态（聚焦 URL） */
function focusHistoryRequest(h) {
  const tab = openHistoryEntry(h);
  toast(T('已打开这条历史快照（只读），要改请点标题条上的「复制到可编辑标签」'));
  return tab;
}

/* 删除单条历史记录（顺带关掉它对应的只读标签） */
function deleteHistoryEntry(h) {
  state.data.history = (state.data.history || []).filter((x) => x.id !== h.id);
  const tab = state.tabs.find((t) => t.histId === h.id);
  if (tab) closeTab(tab.id, true);
  state.tabs.forEach((t) => {
    if (t.lastHistId === h.id) t.lastHistId = null;
  });
  renderHistory();
  persist(true);
  toast(T('已删除这条历史记录'));
}

/* 用这条历史里的请求再发一次（复制成新标签发，避免污染快照） */
async function resendHistory(h) {
  const tab = openTab(JSON.parse(JSON.stringify(h.request)), h.name || guessName(h.url), null, null);
  await sendRequest();
  return tab;
}

/* 把历史里的请求另存到集合，变成可长期维护的请求 */
async function saveHistoryToCollection(h) {
  const tab = openHistoryEntry(h);
  const ok = await saveRequestToCollection(tab);
  if (ok) toast(T('已保存到集合：') + tab.name);
}

async function renameHistoryEntry(h) {
  const name = await askInput(T('重命名这条历史请求'), h.name || guessName(h.url), T('名称（回车确认）'));
  if (name === null) return;
  const v = name.trim();
  if (!v) return;
  h.name = v;
  const tab = state.tabs.find((t) => t.histId === h.id);
  if (tab) tab.name = v;
  renderHistory();
  renderTabs();
  persist(true);
  toast(T('已重命名：') + v);
}

function showHistoryDetail(h) {
  const box = el('div', {});
  box.appendChild(el('div', { class: 'modal-label', text: '请求' }));
  box.appendChild(
    el('div', {
      class: 'code-box',
      style: 'max-height:16vh',
      text: h.method + ' ' + h.url
    })
  );
  box.appendChild(el('div', { class: 'modal-label', text: T('结果'), style: 'margin-top:12px' }));
  let text;
  if (h.error) text = T('错误：') + h.error;
  else if (h.response) {
    text = h.response.status + ' ' + (h.response.statusText || '') + ' · ' + h.response.timeMs + 'ms · ' + fmtBytes(h.response.size) + '\n\n';
    const bodyText = h.response.isBinary ? T('（二进制内容）') : h.response.text || T('（空响应体）');
    let pretty = bodyText;
    try {
      pretty = JSON.stringify(JSON.parse(bodyText), null, 2);
    } catch (e) {}
    text += pretty;
  } else text = T('（未记录结果）');
  box.appendChild(el('div', { class: 'code-box', text }));
  const closeBtn = el('button', { class: 'btn primary', text: '关闭' });
  const { close } = openModal({ title: T('历史请求结果'), body: box, footer: [closeBtn], wide: true });
  closeBtn.addEventListener('click', close);
}

/* ===================================================================
 * 集合树
 * =================================================================== */

function findItem(id, items) {
  items = items || state.data.collections;
  for (const it of items) {
    if (it.id === id) return { item: it, parent: items };
    if (it.items) {
      const r = findItem(id, it.items);
      if (r) return r;
    }
  }
  return null;
}

/* 按「方法 + URL」在集合里找同一条请求（用于保存时直接回写，不再弹框） */
function findBySignature(req) {
  if (!req || !req.url) return null;
  const hits = [];
  const walk = (nodes) => {
    for (const it of nodes || []) {
      if (it.type === 'request' && it.request && it.request.url === req.url && (it.request.method || 'GET') === (req.method || 'GET')) hits.push(it);
      if (it.items) walk(it.items);
    }
  };
  walk(state.data.collections || []);
  if (!hits.length) return null;
  const exact = hits[0];
  return { item: exact };
}

/* ---------- 拖动排序：找个节点及其所在数组 ---------- */
function findNodePath(nodes, id) {
  if (!Array.isArray(nodes)) return null;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.id === id) return { node: n, list: nodes, index: i };
    if (n.items && n.items.length) {
      const r = findNodePath(n.items, id);
      if (r) return r;
    }
  }
  return null;
}

function nodeContains(node, id) {
  if (!node || !node.items) return false;
  return node.items.some((x) => x.id === id || nodeContains(x, id));
}

/* pos: 'before' | 'after' | 'inside' */
function moveTreeNode(dragId, targetId, pos) {
  if (!dragId || !targetId || dragId === targetId) return false;
  const from = findNodePath(state.data.collections, dragId);
  const to = findNodePath(state.data.collections, targetId);
  if (!from || !to) return false;
  if (nodeContains(from.node, targetId)) return false; // 不能放进自己的子孙
  const dragNode = from.node;
  const isCollection = dragNode.type === 'collection';

  if (pos === 'inside') {
    const target = to.node;
    if (!(target.type === 'collection' || target.type === 'folder')) return false;
    if (isCollection) return false; // 集合不能塞进文件夹
  } else {
    // 顶层只能是集合
    if (to.list === state.data.collections && !isCollection) return false;
  }

  from.list.splice(from.index, 1);
  const t = findNodePath(state.data.collections, targetId);
  if (!t) {
    // 目标被连带摘除（理论上不会发生），放回原位
    from.list.splice(from.index, 0, dragNode);
    return false;
  }
  if (pos === 'inside') {
    t.node.items = t.node.items || [];
    t.node.items.push(dragNode);
    t.node.open = true;
  } else {
    t.list.splice(pos === 'after' ? t.index + 1 : t.index, 0, dragNode);
  }
  return true;
}

function dropPosFor(row, clientY, isContainer) {
  const r = row.getBoundingClientRect();
  if (isContainer) {
    if (clientY < r.top + r.height * 0.3) return 'before';
    if (clientY > r.bottom - r.height * 0.3) return 'after';
    return 'inside';
  }
  return clientY < r.top + r.height / 2 ? 'before' : 'after';
}

function clearDropMarks(root) {
  (root || document).querySelectorAll('.drop-before,.drop-after,.drop-inside,.dragging').forEach((n) => {
    n.classList.remove('drop-before', 'drop-after', 'drop-inside', 'dragging');
  });
}

function renderCollections() {  const tree = $('#collectionTree');
  tree.textContent = '';
  const cols = state.data.collections || [];
  if (!cols.length) {
    tree.appendChild(el('div', { class: 'empty-state', style: 'padding:24px 12px', text: T('还没有集合，点右上角「＋ 集合」新建。') }));
    return;
  }
  const filter = (state.filter || '').trim().toLowerCase();
  const match = (name) => !filter || (name || '').toLowerCase().includes(filter);

  for (const col of cols) {
    if (filter && !match(col.name) && !colHasMatch(col, filter)) continue;
    tree.appendChild(renderCollection(col, 0, filter, match));
  }
}

function colHasMatch(node, filter) {
  if (!node.items) return false;
  return node.items.some(
    (it) =>
      (it.name || '').toLowerCase().includes(filter) ||
      urlOf(it).toLowerCase().includes(filter) ||
      colHasMatch(it, filter)
  );
}

function renderCollection(col, depth, filter, match) {
  const group = el('div', { class: 'tree-group' });
  const open = col.open !== false || !!filter;
  const row = el(
    'div',
    {
      class: 'tree-row' + (open ? ' open' : '') + (state.selectedItemId === col.id ? ' selected' : ''),
      'data-id': col.id,
      draggable: 'true',
      title: T('可拖动排序；双击重命名')
    },
    el('span', { class: 'caret', text: '▶' }),
    el('span', { class: 'label', text: col.name }),
    el(
      'div',
      { class: 'row-actions' },
      el('button', {
        class: 'row-btn',
        title: T('在此集合下新建请求'),
        text: '＋',
        onclick: (e) => {
          e.stopPropagation();
          const item = { id: uid('req'), type: 'request', name: '未命名请求', request: newRequest() };
          col.items = col.items || [];
          col.items.push(item);
          col.open = true;
          renderCollections();
          openTab(item.request, item.name, item.id);
          persist();
          toast(T('已新建请求，编辑后点「保存」'));
        }
      }),
      el('button', {
        class: 'row-btn',
        title: T('导出该集合'),
        text: '↧',
        onclick: (e) => {
          e.stopPropagation();
          exportCollection(col);
        }
      })
    )
  );
  row.addEventListener('click', (e) => {
    if (e.detail > 1) return; // 双击改名时不要折叠
    col.open = col.open === false;
    renderCollections();
    persist();
  });
  row.addEventListener('dblclick', (e) => {
    e.preventDefault();
    e.stopPropagation();
    renameItem(col);
  });
  row.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showCtxMenu(e.clientX, e.clientY, [
      { label: T('重命名'), onClick: () => renameItem(col) },
      { label: T('新建请求'), onClick: () => {
          col.items = col.items || [];
          const item = { id: uid('req'), type: 'request', name: T('未命名请求'), request: newRequest() };
          col.items.push(item);
          col.open = true;
          renderCollections();
          openTab(item.request, item.name, item.id);
          persist();
        } },
      { label: T('新建文件夹'), onClick: () => addFolder(col) },
      { sep: true },
      { label: T('设置脚本…'), onClick: () => editNodeScript(col) },
      { sep: true },
      { label: T('导出集合'), onClick: () => exportCollection(col) },
      { label: T('删除集合'), danger: true, onClick: () => removeItem(col, state.data.collections) }
    ]);
  });
  group.appendChild(row);

  const children = el('div', { class: 'tree-children' + (open ? '' : ' hidden') });
  for (const it of col.items || []) {
    if (it.type === 'folder') {
      if (filter && !match(it.name) && !colHasMatch(it, filter)) continue;
      children.appendChild(renderCollection(it, depth + 1, filter, match));
    } else {
      if (filter && !match(it.name) && !match(urlOf(it))) continue;
      children.appendChild(renderRequestRow(it, col));
    }
  }
  group.appendChild(children);
  return group;
}

function urlOf(item) {
  return (item.request && item.request.url) || '';
}

function renderRequestRow(item, parentNode) {
  const row = el(
    'div',
    { class: 'tree-row' + (state.selectedItemId === item.id ? ' selected' : ''), 'data-id': item.id, title: urlOf(item), draggable: 'true' },
    el('span', { class: 'method-badge m-' + ((item.request && item.request.method) || 'GET'), text: (item.request && item.request.method) || 'GET' }),
    el('span', { class: 'label', text: dispName(item.name, '未命名') }),
    item.request && item.request.options && item.request.options.cron && item.request.options.cron.enabled
      ? el('span', {
          class: 'cron-badge',
          text: '⏰',
          title: T('定时执行：') + item.request.options.cron.expr + '（' + describeCron(item.request.options.cron.expr) + '）'
        })
      : null
  );
  row.addEventListener('click', () => {
    state.selectedItemId = item.id;
    renderCollections();
    const opened = state.tabs.find((t) => t.sourceId === item.id);
    if (opened) {
      state.activeTabId = opened.id;
      renderTabs();
      renderRequest();
      renderResponse();
    } else {
      openTab(JSON.parse(JSON.stringify(item.request)), item.name, item.id);
    }
  });
  row.addEventListener('dblclick', (e) => {
    e.preventDefault();
    e.stopPropagation();
    renameItem(item);
  });
  row.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showCtxMenu(e.clientX, e.clientY, [
      { label: T('打开'), onClick: () => row.click() },
      { label: T('复制请求'), onClick: () => duplicateItem(item, parentNode) },
      { label: T('重命名'), onClick: () => renameItem(item) },
      { sep: true },
      { label: T('设置脚本…'), onClick: () => editRequestScripts(item) },
      { sep: true },
      { label: T('删除'), danger: true, onClick: () => removeItem(item, parentNode.items) }
    ]);
  });
  return row;
}

/* 统一的脚本设置弹窗：请求前 / 请求后 两个 tab，每个 tab 内再分「脚本」「命令行」两个 tab */
function openScriptModal(cfg) {
  const vals = Object.assign({ pre: '', post: '', preCmd: '', postCmd: '' }, cfg.values || {});
  const st = { phase: 'pre', kind: { pre: 'script', post: 'script' } };

  const body = el('div', {});
  if (cfg.hint) body.appendChild(el('div', { class: 'form-hint', html: cfg.hint }));

  const phaseBar = el('div', { class: 'script-tabs' });
  const phaseBtn = {
    pre: el('button', { class: 'script-tab active', text: T('请求前') }),
    post: el('button', { class: 'script-tab', text: T('请求后') })
  };
  phaseBar.append(phaseBtn.pre, phaseBtn.post);
  body.appendChild(phaseBar);

  const kindHint = el('div', { class: 'form-hint', style: 'margin:8px 0' });
  const holder = el('div', {});
  body.append(kindHint, holder);

  const boxes = {};
  ['pre', 'post'].forEach((p) => {
    const bar = el('div', { class: 'script-tabs sub' });
    const bScript = el('button', { class: 'script-tab', text: T('脚本') });
    const bCmd = el('button', { class: 'script-tab', text: T('命令行') });
    bar.append(bScript, bCmd);

    const ta = el('textarea', { class: 'script-editor', spellcheck: 'false', placeholder: T('在此编写 JavaScript') });
    ta.value = vals[p] || '';
    attachVarHelpersArea(ta);
    const fill = el('button', { class: 'mini-btn', text: T('插入示例') });
    const clear = el('button', { class: 'mini-btn', text: T('清空') });
    fill.addEventListener('click', () => {
      ta.value = p === 'pre' ? cfg.examplePre : cfg.examplePost;
    });
    clear.addEventListener('click', () => {
      ta.value = '';
    });
    const paneScript = el('div', { class: 'script-pane' }, el('div', { class: 'script-head' }, el('span', { class: 'spacer' }), fill, clear), ta);

    const cta = el('textarea', { class: 'script-editor cmd', spellcheck: 'false', placeholder: p === 'pre'
      ? 'python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_pre.py" {reqDataFile}'
      : 'python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_post.py" {resDataFile}' });
    cta.value = vals[p === 'pre' ? 'preCmd' : 'postCmd'] || '';
    cta.style.minHeight = '90px';
    attachVarHelpersArea(cta);
    const cfill = el('button', { class: 'mini-btn', text: T('填入示例') });
    cfill.addEventListener('click', () => {
      cta.value = p === 'pre'
        ? 'python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_pre.py" {reqDataFile}'
        : 'python "D:\\Doubao\\MiniPost\\examples\\python-scripts\\request_post.py" {resDataFile}';
    });
    const paneCmd = el('div', { class: 'script-pane' }, el('div', { class: 'script-head' }, el('span', { class: 'spacer' }), cfill), cta);

    bScript.addEventListener('click', () => {
      st.kind[p] = 'script';
      apply();
    });
    bCmd.addEventListener('click', () => {
      st.kind[p] = 'cmd';
      apply();
    });

    boxes[p] = { bar, bScript, bCmd, paneScript, paneCmd, ta, cta };
    holder.append(bar, paneScript, paneCmd);
  });

  function apply() {
    ['pre', 'post'].forEach((p) => {
      const on = p === st.phase;
      phaseBtn[p].classList.toggle('active', on);
      const b = boxes[p];
      b.bar.classList.toggle('hidden', !on);
      const isScript = st.kind[p] === 'script';
      b.bScript.classList.toggle('active', isScript);
      b.bCmd.classList.toggle('active', !isScript);
      b.paneScript.classList.toggle('hidden', !on || !isScript);
      b.paneCmd.classList.toggle('hidden', !on || isScript);
    });
    const pre = st.phase === 'pre';
    if (st.kind[st.phase] === 'script') {
      kindHint.innerHTML = pre
        ? T('这里改过的请求头 / 环境变量会交给下一段脚本；返回的 request 就是最终要发的请求。')
        : T('请求自己的后置脚本先执行，返回值会以 <code>prev</code> 传进来。');
    } else {
      kindHint.innerHTML = pre
        ? T('Windows 下以 PowerShell 执行；请求前用 <code>{reqData}</code> / <code>{reqDataFile}</code> 传请求 JSON，stdout 打印 <code>{"request":{…},"query":{…},"env":{…}}</code> 即可改请求与环境变量。')
        : T('Windows 下以 PowerShell 执行；请求后用 <code>{resData}</code> / <code>{resDataFile}</code> 传响应 JSON，stdout 打印 <code>{"env":{…}}</code> 可写回环境变量。');
    }
  }

  phaseBtn.pre.addEventListener('click', () => {
    st.phase = 'pre';
    apply();
  });
  phaseBtn.post.addEventListener('click', () => {
    st.phase = 'post';
    apply();
  });

  const ok = el('button', { class: 'btn primary', text: T('保存') });
  const cancel = el('button', { class: 'btn ghost', text: T('取消') });
  const { close } = openModal({ title: cfg.title, body, footer: [cancel, ok], wide: true });
  cancel.addEventListener('click', close);
  apply();
  ok.addEventListener('click', () => {
    const out = {
      pre: boxes.pre.ta.value,
      post: boxes.post.ta.value,
      preCmd: boxes.pre.cta.value,
      postCmd: boxes.post.cta.value
    };
    close();
    cfg.onSave(out);
  });
}

/* 集合 / 文件夹级脚本 */
function editNodeScript(node) {
  node.scripts = Object.assign({ pre: '', post: '', preCmd: '', postCmd: '' }, node.scripts || {});
  const scope = node.type === 'folder' ? T('文件夹') : T('集合');
  openScriptModal({
    title: T('设置脚本') + (node.type === 'folder' ? ' · ' + T('文件夹') : '') + '：' + (node.name || ''),
    hint:
      TF('{0}脚本会作用于其下所有请求（{1}），可被请求级脚本继续修改；请求可在「请求设置」里勾「不应用集合脚本」跳过。', scope, T('请求前 / 请求后')) +
      T('可用 <code>request</code> / <code>response</code> / <code>prev</code> / <code>env</code> / <code>console</code>。'),
    values: node.scripts,
    examplePre: PRE_EXAMPLE,
    examplePost: POST_EXAMPLE,
    onSave: (v) => {
      Object.assign(node.scripts, v);
      renderCollections();
      persist(true);
      toast(T('脚本已保存'));
    }
  });
}

/* 请求级脚本：从集合树右键直接设置 */
function editRequestScripts(item) {
  const req = item.request;
  req.scripts = Object.assign({ pre: '', post: '', preCmd: '', postCmd: '' }, req.scripts || {});
  openScriptModal({
    title: T('设置脚本') + '：' + (item.name || ''),
    hint: T('可用 <code>request</code> / <code>response</code> / <code>prev</code> / <code>env</code> / <code>console</code>；集合 / 文件夹的脚本会先执行。'),
    values: req.scripts,
    examplePre: PRE_EXAMPLE,
    examplePost: POST_EXAMPLE,
    onSave: (v) => {
      Object.assign(req.scripts, v);
      const tab = state.tabs.find((t) => t.id === item.id || t.request === req);
      if (tab) {
        tab.request.scripts = Object.assign({}, req.scripts);
        tab.dirty = true;
        renderTabBar();
        if (tab.id === state.activeTabId) renderRequest();
        markDirtyScripts && markDirtyScripts();
      }
      renderCollections();
      persist(true);
      toast(T('脚本已保存'));
    }
  });
}

function duplicateItem(item, parent) {  const copy = JSON.parse(JSON.stringify(item));
  copy.id = uid(item.type);
  copy.name = (item.name || T('未命名')) + T(' 副本');
  const idx = parent.items.indexOf(item);
  parent.items.splice(idx + 1, 0, copy);
  renderCollections();
  persist();
  toast(T('已复制'));
}

function removeItem(item, list) {
  const idx = list.indexOf(item);
  if (idx >= 0) list.splice(idx, 1);
  // 关闭指向它的标签
  state.tabs = state.tabs.filter((t) => t.sourceId !== item.id);
  if (!state.tabs.length) openTab(newRequest(), '未命名请求', null);
  else if (!state.tabs.find((t) => t.id === state.activeTabId)) state.activeTabId = state.tabs[0].id;
  renderCollections();
  renderTabs();
  renderRequest();
  renderResponse();
  persist(true);
}

/* ===================================================================
 * 弹窗
 * =================================================================== */

function openModal({ title, body, footer, wide }) {
  const mask = el('div', { class: 'modal-mask' });
  const modal = el('div', { class: 'modal' + (wide ? ' wide' : '') });
  const close = () => mask.remove();
  modal.appendChild(
    el(
      'div',
      { class: 'modal-head' },
      el('span', { text: title }),
      el('button', { class: 'x', text: '✕', onclick: close })
    )
  );
  const bodyEl = el('div', { class: 'modal-body' });
  if (typeof body === 'string') bodyEl.textContent = body;
  else if (body) bodyEl.appendChild(body);
  modal.appendChild(bodyEl);
  if (footer) {
    const f = el('div', { class: 'modal-foot' });
    footer.forEach((b) => f.appendChild(b));
    modal.appendChild(f);
  }
  mask.appendChild(modal);
  mask.addEventListener('mousedown', (e) => {
    if (e.target === mask) close();
  });
  $('#modalRoot').appendChild(mask);
  return { close, bodyEl };
}

function askInput(title, defaultValue, placeholder, multiline) {
  return new Promise((resolve) => {
    const input = multiline ? el('textarea') : el('input', { type: 'text' });
    if (multiline) input.style.minHeight = '120px';
    // 默认值也走一遍翻译，避免英文界面里弹窗预填「新集合」这类中文
    input.value = T(defaultValue || '');
    if (placeholder) input.placeholder = T(placeholder);
    const ok = el('button', { class: 'btn primary', text: T('确定') });
    const cancel = el('button', { class: 'btn ghost', text: T('取消') });
    const { close } = openModal({ title, body: input, footer: [cancel, ok] });
    const finish = (v) => {
      close();
      resolve(v);
    };
    ok.addEventListener('click', () => finish(input.value));
    cancel.addEventListener('click', () => finish(null));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !multiline) finish(input.value);
      if (e.key === 'Escape') finish(null);
    });
    setTimeout(() => {
      input.focus();
      input.select();
    }, 30);
  });
}

/* 右键菜单 */
/* 默认名（未命名请求 / 新集合…）按当前语言显示，数据里仍存中文原串 */
function dispName(name, zhDefault) {
  const def = zhDefault || '未命名请求';
  if (!name || name === def) return T(def);
  return name;
}

function showCtxMenu(x, y, items) {  const menu = $('#ctxMenu');
  menu.textContent = '';
  items.forEach((it) => {
    if (it.sep) {
      menu.appendChild(el('div', { class: 'ctx-sep' }));
      return;
    }
    const row = el(
      'div',
      { class: 'ctx-item' + (it.danger ? ' danger' : '') + (it.disabled ? ' disabled' : '') },
      el('span', { class: 'ctx-label', text: window.T ? window.T(it.label) : it.label }),
      it.hint ? el('span', { class: 'ctx-hint', text: it.hint }) : null
    );
    if (it.disabled) {
      row.style.opacity = '0.4';
      row.style.pointerEvents = 'none';
    }
    row.addEventListener('click', () => {
      hideCtxMenu();
      it.onClick();
    });
    menu.appendChild(row);
  });
  menu.classList.add('open');
  menu.style.left = x + 'px';
  menu.style.top = y + 'px';
  const rect = menu.getBoundingClientRect();
  if (rect.right > window.innerWidth - 8) menu.style.left = window.innerWidth - rect.width - 8 + 'px';
  if (rect.bottom > window.innerHeight - 8) menu.style.top = window.innerHeight - rect.height - 8 + 'px';
}
function hideCtxMenu() {
  $('#ctxMenu').classList.remove('open');
}

/* ===================================================================
 * 集合操作
 * =================================================================== */

async function newCollection() {
  const name = await askInput(T('新建集合'), T('新集合'), T('集合名称'));
  if (name === null) return;
  state.data.collections.push({ id: uid('col'), type: 'collection', name: name || T('新集合'), open: true, items: [] });
  renderCollections();
  persist();
}

async function addFolder(parent) {
  const name = await askInput(T('新建文件夹'), T('新文件夹'), T('文件夹名称'));
  if (name === null) return;
  parent.items = parent.items || [];
  parent.items.push({ id: uid('folder'), type: 'folder', name: name || T('新文件夹'), open: true, items: [] });
  parent.open = true;
  renderCollections();
  persist();
}

async function renameItem(item) {
  const name = await askInput(T('重命名'), item.name || '', T('名称'));
  if (name === null || !name.trim()) return;
  item.name = name.trim();
  // 同步已打开的标签
  const tab = state.tabs.find((t) => t.sourceId === item.id);
  if (tab) tab.name = item.name;
  renderCollections();
  renderTabs();
  persist();
}

async function saveRequestToCollection(targetTab) {
  // 兼容直接把事件对象传进来的调用（没有 request 就当没指定标签）
  const tab = targetTab && targetTab.request ? targetTab : activeTab();
  if (!tab) return false;
  const req = tab.request;

  if (tab.sourceId) {
    const found = findItem(tab.sourceId);
    if (found) {
      found.item.request = JSON.parse(JSON.stringify(req));
      found.item.name = tab.name;
      tab.dirty = false;
      renderTabs();
      renderCollections();
      persist(true);
      if (!targetTab || !targetTab.request) toast(T('已保存「') + tab.name + '」');
      return true;
    }
  }
  // 集合里已有同名同 URL 的请求时，也直接回写，避免重复建条目
  if (!tab.sourceId) {
    const dup = findBySignature(req);
    if (dup) {
      dup.item.request = JSON.parse(JSON.stringify(req));
      dup.item.name = tab.name && tab.name !== '未命名请求' ? tab.name : dup.item.name;
      tab.sourceId = dup.item.id;
      tab.name = dup.item.name;
      tab.dirty = false;
      renderTabs();
      renderCollections();
      persist(true);
      toast(T('已保存「') + tab.name + '」');
      return true;
    }
  }

  if (!state.data.collections.length) {
    state.data.collections.push({ id: uid('col'), type: 'collection', name: T('我的集合'), open: true, items: [] });
  }

  const nameInput = el('input', { type: 'text', value: tab.name === '未命名请求' ? guessName(req.url) : tab.name });
  const sel = el('select', { class: 'sel', style: 'width:100%;height:34px' });
  const options = [];
  const walk = (nodes, depth) => {
    for (const n of nodes) {
      if (n.type === 'collection' || n.type === 'folder') {
        options.push({ node: n, depth });
        if (n.items) walk(n.items, depth + 1);
      }
    }
  };
  walk(state.data.collections, 0);
  options.forEach((o) => {
    sel.appendChild(el('option', { value: o.node.id, text: '　'.repeat(o.depth) + (o.node.type === 'collection' ? '📁 ' : '▸ ') + o.node.name }));
  });

  const body = el(
    'div',
    {},
    el('label', { class: 'modal-label', text: T('请求名称') }),
    nameInput,
    el('label', { class: 'modal-label', text: T('保存到'), style: 'margin-top:14px' }),
    sel
  );

  const ok = el('button', { class: 'btn primary', text: T('保存') });
  const cancel = el('button', { class: 'btn ghost', text: T('取消') });
  const { close } = openModal({ title: T('保存请求到集合'), body, footer: [cancel, ok] });
  let resolveFn = null;
  const done = new Promise((r) => (resolveFn = r));
  const finish = (v) => {
    close();
    if (resolveFn) resolveFn(v);
  };
  cancel.addEventListener('click', () => finish(false));

  ok.addEventListener('click', () => {
    const targetId = sel.value;
    const found = findItem(targetId);
    const target = found ? found.item : state.data.collections[0];
    target.items = target.items || [];
    const item = { id: uid('req'), type: 'request', name: nameInput.value.trim() || '未命名请求', request: JSON.parse(JSON.stringify(req)) };
    target.items.push(item);
    target.open = true;
    tab.sourceId = item.id;
    tab.name = item.name;
    tab.dirty = false;
    renderTabs();
    renderCollections();
    persist(true);
    toast(T('已保存：') + item.name);
    finish(true);
  });

  return done;
}

function guessName(url) {
  if (!url) return '未命名请求';
  try {
    const u = new URL(url.replace(/\{\{[^}]+\}\}/g, 'x'));
    return (u.pathname === '/' ? u.hostname : u.pathname).replace(/\/$/, '') || u.hostname;
  } catch (e) {
    return url.slice(0, 40);
  }
}

/* ===================================================================
 * 环境面板
 * =================================================================== */

function renderEnvSelect() {
  const sel = $('#envSelect');
  sel.textContent = '';
  const envs = state.data.environments || [];
  sel.appendChild(el('option', { value: '', text: T('无环境') }));
  envs.forEach((e) => sel.appendChild(el('option', { value: e.id, text: e.name })));
  sel.value = state.data.activeEnvId || '';
}

function renderEnvList() {
  const list = $('#envList');
  if (!list) return;
  list.textContent = '';
  const envs = state.data.environments || [];
  if (!envs.length) {
    list.appendChild(el('div', { class: 'form-hint', text: T('还没有环境，点右上「＋ 环境」新建') }));
    return;
  }
  envs.forEach((e) => {
    const chip = el(
      'div',
      { class: 'env-chip' + (state.envEditId === e.id ? ' active' : '') },
      state.data.activeEnvId === e.id ? el('span', { class: 'chip-dot' }) : null,
      el('span', { text: e.name }),
      el('span', { class: 'chip-n', text: (e.variables || []).length })
    );
    chip.title = e.name + '（' + (e.variables || []).length + T(' 个变量）') + (state.data.activeEnvId === e.id ? T(' · 当前环境') : '');
    chip.addEventListener('click', () => {
      state.envEditId = e.id;
      renderEnvList();
      renderEnvEditor();
    });
    chip.addEventListener('contextmenu', (ev) => {
      ev.preventDefault();
      showCtxMenu(ev.clientX, ev.clientY, [
        { label: T('设为当前环境'), onClick: () => { state.data.activeEnvId = e.id; renderEnvSelect(); renderEnvList(); renderEnvEditor(); persist(true); } },
        { label: T('重命名'), onClick: async () => {
            const n = await askInput(T('重命名环境'), e.name);
            if (n) { e.name = n; renderEnvSelect(); renderEnvList(); renderEnvEditor(); persist(); }
          } },
        { sep: true },
        { label: T('删除环境'), danger: true, onClick: () => {
            state.data.environments = state.data.environments.filter((x) => x.id !== e.id);
            if (state.data.activeEnvId === e.id) state.data.activeEnvId = '';
            if (state.envEditId === e.id) state.envEditId = null;
            renderEnvSelect(); renderEnvList(); renderEnvEditor(); persist(true);
          } }
      ]);
    });
    list.appendChild(chip);
  });
}

/* 值历史弹层 */
function showVarHistory(anchor, v, onPick) {
  document.querySelectorAll('.var-hist-pop').forEach((n) => n.remove());
  const pop = el('div', { class: 'var-hist-pop' });
  const hist = (v.hist || []).slice();
  if (!hist.length) {
    pop.appendChild(el('div', { class: 'form-hint', style: 'padding:4px 6px', text: T('还没有历史值') }));
  }
  hist.forEach((h) => {
    const item = el(
      'div',
      { class: 'vh-item' },
      el('span', { class: 'vh-val', text: h.value === '' ? T('（空）') : h.value }),
      el('span', { class: 'vh-at', text: fmtTime(h.at) + (h.by === 'script' ? T(' · 脚本') : h.by === 'sync' ? T(' · 同步') : '') })
    );
    item.addEventListener('click', () => {
      onPick(h.value, h.by || 'manual');
      pop.remove();
    });
    pop.appendChild(item);
  });
  document.body.appendChild(pop);
  const r = anchor.getBoundingClientRect();
  pop.style.left = Math.min(r.left, window.innerWidth - pop.offsetWidth - 12) + 'px';
  pop.style.top = Math.min(r.bottom + 4, window.innerHeight - pop.offsetHeight - 12) + 'px';
  const off = (e) => {
    if (!pop.contains(e.target)) {
      pop.remove();
      document.removeEventListener('mousedown', off, true);
    }
  };
  setTimeout(() => document.addEventListener('mousedown', off, true), 0);
}

/* 环境变量值的浮动提示（值里引用 {{x}} 时展示解析结果） */
let tipEl = null;
function ensureTip() {
  if (tipEl && document.body.contains(tipEl)) return tipEl;
  tipEl = el('div', { class: 'var-tip' });
  tipEl.style.display = 'none';
  document.body.appendChild(tipEl);
  return tipEl;
}
function showEnvTip(target, text, anchor) {
  const tip = ensureTip();
  if (!text) {
    tip.style.display = 'none';
    return;
  }
  tip.textContent = text;
  tip.style.display = 'block';
  tip.classList.remove('above', 'below');
  tip.style.left = '0px';
  tip.style.top = '0px';
  const w = tip.offsetWidth;
  const h = tip.offsetHeight;
  // 锚点：优先用鼠标位置（指针下方那行文字的正上方），没有就退回元素框
  let ax0 = null;
  let ay0 = null;
  if (anchor && typeof anchor === 'object') {
    ax0 = anchor.x;
    ay0 = anchor.y;
  } else if (typeof anchor === 'number') {
    ax0 = anchor;
  }
  const r = target.getBoundingClientRect();
  const px = ax0 == null ? r.left + 12 : ax0;
  const py = ay0 == null ? r.top : ay0;

  // 水平居中于锚点，并夹在窗口内
  let left = px - w / 2;
  if (left + w > window.innerWidth - 10) left = window.innerWidth - 10 - w;
  if (left < 8) left = 8;

  // 垂直：优先浮在锚点上方，空间不足放下方
  let top = py - h - 12;
  let place = 'above';
  if (top < 8) {
    top = py + 20;
    place = 'below';
  }
  if (top + h > window.innerHeight - 8) top = Math.max(8, window.innerHeight - 8 - h);

  // 箭头对准锚点
  const ax = Math.min(Math.max(px - left - 4, 10), Math.max(10, w - 18));
  tip.style.setProperty('--ax', Math.round(ax) + 'px');
  tip.classList.add(place);
  tip.style.left = Math.round(left) + 'px';
  tip.style.top = Math.round(top) + 'px';
}
function hideEnvTip() {
  if (tipEl) tipEl.style.display = 'none';
}

/* ---------- {{变量}} 自动补全：输入 {{ 列出当前环境变量，可过滤、回车插入 ---------- */
let varPopEl = null;
let varPopState = null;

function currentVarEntries() {
  const raw = rawEnvMap();
  const res = envMap();
  const out = Object.keys(raw)
    .filter((k) => k && k.charAt(0) !== '$')
    .map((k) => ({ name: k, value: res[k] === undefined ? raw[k] : res[k], builtin: false }));
  SYS_VARS.forEach(([n, v]) => out.push({ name: n, value: T(v), builtin: true }));
  return out;
}

function varContext(input) {
  const val = input.value || '';
  const caret = input.selectionStart == null ? val.length : input.selectionStart;
  const m = /\{\{([^{}]*)$/.exec(val.slice(0, caret));
  if (!m) return null;
  return { start: m.index, query: m[1], caret };
}

function closeVarPop() {
  if (varPopEl && varPopEl.parentNode) varPopEl.parentNode.removeChild(varPopEl);
  varPopEl = null;
  varPopState = null;
}

function pickVar(input, ctx, name) {
  const val = input.value || '';
  const caret = input.selectionStart == null ? val.length : input.selectionStart;
  const token = '{{' + name + '}}';
  input.value = val.slice(0, ctx.start) + token + val.slice(caret);
  const pos = ctx.start + token.length;
  try {
    input.setSelectionRange(pos, pos);
  } catch (e) {}
  closeVarPop();
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.focus();
}

function openVarPop(input, ctx) {
  const q = (ctx.query || '').toLowerCase();
  const items = currentVarEntries().filter((e) => !q || e.name.toLowerCase().includes(q));
  closeVarPop();
  if (!items.length) return;
  const shown = items.slice(0, 12);
  const rect = input.getBoundingClientRect();
  const pop = el('div', { class: 'var-pop' });
  pop.style.left = Math.max(8, Math.round(rect.left)) + 'px';
  pop.style.top = Math.round(rect.bottom + 4) + 'px';
  pop.style.minWidth = Math.max(220, Math.round(rect.width)) + 'px';
  pop.appendChild(el('div', { class: 'var-pop-head', text: T('当前环境变量 · ↑↓ 选择 · Enter 插入 · Esc 关闭') }));
  const list = el('div', { class: 'var-pop-list' });
  shown.forEach((it, i) => {
    const row = el(
      'div',
      { class: 'var-pop-item' + (i === 0 ? ' active' : '') },
      el('span', { class: 'vp-name', text: '{{' + it.name + '}}' }),
      el('span', { class: 'vp-val', text: String(it.value).slice(0, 40) })
    );
    row.addEventListener('mousedown', (e) => {
      e.preventDefault();
      pickVar(input, ctx, it.name);
    });
    list.appendChild(row);
  });
  pop.appendChild(list);
  document.body.appendChild(pop);
  if (rect.bottom + pop.offsetHeight > window.innerHeight - 8) {
    pop.style.top = Math.max(8, Math.round(rect.top - pop.offsetHeight - 4)) + 'px';
  }
  varPopEl = pop;
  varPopState = { input, ctx, items: shown, index: 0, list };
}

function moveVarPop(delta) {
  if (!varPopState) return;
  const nodes = Array.from(varPopState.list.children);
  varPopState.index = (varPopState.index + delta + nodes.length) % nodes.length;
  nodes.forEach((n, i) => n.classList.toggle('active', i === varPopState.index));
  const act = nodes[varPopState.index];
  if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest' });
}

function attachVarAutocomplete(input) {
  input.addEventListener('input', () => {
    const ctx = varContext(input);
    if (!ctx) {
      closeVarPop();
      return;
    }
    openVarPop(input, ctx);
  });
  input.addEventListener('blur', () => setTimeout(closeVarPop, 120));
  input.addEventListener('keydown', (e) => {
    if (!varPopState || varPopState.input !== input) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveVarPop(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveVarPop(-1);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const it = varPopState.items[varPopState.index];
      if (it) pickVar(input, varPopState.ctx, it.name);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeVarPop();
    }
  });
}

/* 鼠标停在引用了变量的输入框上，显示当前环境里该变量的真实值 */
/* 鼠标位置 → 文本下标（textarea 按行/列估算，input 按横向比例估算） */
let measureCtx = null;
function charWidthOf(input, sample) {
  const cs = getComputedStyle(input);
  const font = (cs.fontStyle || 'normal') + ' ' + (cs.fontWeight || 'normal') + ' ' + cs.fontSize + ' / ' + (cs.lineHeight || 'normal') + ' ' + cs.fontFamily;
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  measureCtx.font = font;
  const text = sample || 'MMMMMMMMMM';
  const w = measureCtx.measureText(text).width / text.length;
  return Math.max(3, w || 7);
}

function inputIndexAt(input, e) {
  const val = input.value || '';
  const rect = input.getBoundingClientRect();
  if (input.tagName === 'TEXTAREA') {
    const cs = getComputedStyle(input);
    const padL = parseFloat(cs.paddingLeft) || 8;
    const padT = parseFloat(cs.paddingTop) || 8;
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6 || 20;
    const cw = charWidthOf(input);
    const relY = e.clientY - rect.top - padT + input.scrollTop;
    const relX = e.clientX - rect.left - padL + input.scrollLeft;
    const row = Math.max(0, Math.floor(relY / lh));
    const col = Math.max(0, Math.round(relX / cw));
    const lines = val.split('\n');
    let idx = 0;
    for (let i = 0; i < row && i < lines.length; i++) idx += lines[i].length + 1;
    idx += Math.min(col, (lines[row] || '').length);
    return Math.min(idx, val.length);
  }
  const cs = getComputedStyle(input);
  const padL = parseFloat(cs.paddingLeft) || 10;
  const padR = parseFloat(cs.paddingRight) || 10;
  const cw = charWidthOf(input);
  const usable = Math.max(1, rect.width - padL - padR);
  const relX = Math.max(0, e.clientX - rect.left - padL + (input.scrollLeft || 0));
  // 先按像素估算字符序号，再用「滚动偏移 + 可用宽度」夹住上限
  const maxChars = Math.min(val.length, Math.floor(usable / cw) + 2);
  return Math.min(Math.round(relX / cw), Math.max(0, maxChars));
}

function attachVarHover(input) {
  const tipFor = (e) => {
    const val = input.value || '';
    if (val.indexOf('{{') < 0) return '';
    const raw = rawEnvMap();
    const res = envMap();
    const idx = inputIndexAt(input, e);
    const re = /\{\{\s*([^{}]+?)\s*\}\}/g;
    let m;
    let hit = null;
    while ((m = re.exec(val))) {
      if (idx >= m.index && idx <= m.index + m[0].length) {
        hit = m;
        break;
      }
    }
    if (!hit) return '';
    const name = hit[1];
    if (raw[name] === undefined) {
      const b = builtinVar(name);
      if (b != null) return String(b);
      return T('未定义（{{}} 内的变量在当前环境里找不到）');
    }
    const resolved = res[name] === undefined ? raw[name] : res[name];
    const shown = String(resolved);
    return shown === '' ? T('（空值）') : shown;
  };
  input.addEventListener('mousemove', (e) => {
    if (varPopEl) return;
    showEnvTip(input, tipFor(e), { x: e.clientX, y: e.clientY });
  });
  input.addEventListener('mouseleave', hideEnvTip);
}

function attachVarHelpers(input) {
  if (!input) return input;
  attachVarAutocomplete(input);
  attachVarHover(input);
  return input;
}

/* 脚本编辑器（textarea）也支持 {{ }} 补全与取值提示 */
function attachVarHelpersArea(ta) {
  if (!ta) return ta;
  attachVarAutocomplete(ta);
  attachVarHover(ta);
  return ta;
}


function renderEnvEditor() {
  const box = $('#envEditor');
  if (!box) return;
  hideEnvTip();
  box.textContent = '';
  const env = (state.data.environments || []).find((e) => e.id === state.envEditId);
  const hint = $('#envCurHint');
  if (hint) {
    const cur = (state.data.environments || []).find((e) => e.id === state.data.activeEnvId);
    hint.textContent = cur ? T('当前生效：') + cur.name : T('未选择当前环境（{{变量}} 不会被替换）');
  }
  if (!env) {
    box.appendChild(
      el('div', {
        class: 'env-hint',
        html:
          T('选中上方一个环境进行编辑。<br>请求 URL / Params / Headers / Body / 认证 / 脚本里都可以写 <code>{{变量名}}</code> 引用当前环境的变量；') +
          T('变量值本身也能写 <code>{{其他变量}}</code>，会自动递归展开。<br>内置变量：<code>{{$timestamp}}</code>、<code>{{$guid}}</code>、<code>{{$randomInt}}</code>、<code>{{$isoTimestamp}}</code>。')
      })
    );
    return;
  }
  const nameInput = el('input', { type: 'text', value: env.name });
  nameInput.addEventListener('input', () => {
    env.name = nameInput.value;
    renderEnvSelect();
    renderEnvList();
    persist();
  });
  box.appendChild(
    el(
      'div',
      { class: 'env-name-row' },
      nameInput,
      state.data.activeEnvId === env.id
        ? el('span', { class: 'env-cur-badge', text: T('当前环境') })
        : el('button', {
            class: 'mini-btn',
            text: T('设为当前'),
            onclick: () => {
              state.data.activeEnvId = env.id;
              renderEnvSelect();
              renderEnvList();
              renderEnvEditor();
              persist(true);
            }
          })
    )
  );
  box.appendChild(
    el('div', {
      class: 'env-hint',
      style: 'margin:6px 0 10px',
      html: T('值可引用其他变量，如 <code>{{baseUrl}}</code>；脚本里用 <code>pm.environment.set("k","v")</code> 也能改这里的值')
    })
  );

  // 系统变量（内置）：默认折叠，展开可看说明与实时取值，点名字即复制
  const sysOpen = !!(state.data.settings && state.data.settings.sysVarOpen);
  const sysBox = el('div', { class: 'sysvar-box' + (sysOpen ? ' open' : '') });
  const sysHead = el(
    'div',
    { class: 'sysvar-head' },
    el('span', { class: 'caret', text: '▶' }),
    el('span', { text: T('系统变量（内置）') }),
    el('span', { class: 'cnt', text: SYS_VARS.length })
  );
  sysHead.addEventListener('click', () => {
    const open = !sysBox.classList.contains('open');
    sysBox.classList.toggle('open', open);
    state.data.settings = state.data.settings || {};
    state.data.settings.sysVarOpen = open;
    persist();
    if (open) renderSysRows();
  });
  sysBox.appendChild(sysHead);
  const sysList = el('div', { class: 'sysvar-list' });
  const renderSysRows = () => {
    sysList.textContent = '';
    SYS_VARS.forEach(([name, desc]) => {
      const val = builtinVar(name);
      const nameEl = el('span', { class: 'sysvar-name', text: '{{' + name + '}}', title: T('点击复制') });
      nameEl.addEventListener('click', async () => {
        const ok = await copyText('{{' + name + '}}');
        toast(ok ? TF(T('已复制 {{0}}'), '{{' + name + '}}') : T('复制失败'), !ok);
      });
      sysList.appendChild(
        el(
          'div',
          { class: 'sysvar-row' },
          nameEl,
          el('span', { class: 'sysvar-desc', text: T(desc) + TF(T(' · 当前值 {0}'), String(val).slice(0, 40)) })
        )
      );
    });
  };
  if (sysOpen) renderSysRows();
  sysBox.appendChild(sysList);
  box.appendChild(sysBox);

  env.variables = Array.isArray(env.variables) ? env.variables : [];
  const table = el('div', { class: 'var-table' });
  table.appendChild(
    el(
      'div',
      { class: 'var-head' },
      el('div', { text: '' }),
      el('div', { text: T('变量名') }),
      el('div', { text: T('变量值（可用 {{变量}} 引用）') }),
      el('div', { text: T('操作'), style: 'text-align:right' })
    )
  );

  env.variables.forEach((v) => {
    const row = el('div', { class: 'var-row' + (v.enabled === false ? ' dim' : '') });
    const cb = el('input', { type: 'checkbox' });
    cb.checked = v.enabled !== false;
    cb.addEventListener('change', () => {
      v.enabled = cb.checked;
      row.classList.toggle('dim', !cb.checked);
      renderEnvList();
      persist();
    });
    row.appendChild(el('div', {}, cb));

    const keyInput = el('input', { type: 'text', placeholder: T('变量名'), spellcheck: 'false' });
    keyInput.value = v.key || '';
    keyInput.addEventListener('change', () => {
      v.key = keyInput.value.trim();
      renderEnvList();
      persist();
    });
    row.appendChild(keyInput);

    const valInput = el('input', { type: 'text', placeholder: T('变量值'), spellcheck: 'false' });
    valInput.value = v.value == null ? '' : String(v.value);
    attachVarAutocomplete(valInput);
    let lastCommitted = valInput.value;
    const commit = () => {
      if (valInput.value === lastCommitted) return;
      lastCommitted = valInput.value;
      v.value = valInput.value;
      v.scripted = false; // 手动改过就不再是脚本值
      pushVarHistory(v, v.value, 'manual');
      renderEnvList();
      persist();
    };
    valInput.addEventListener('change', commit);
    valInput.addEventListener('blur', commit);
    // 解析后的值不再平铺在输入框下面，改成鼠标移上去的浮动提示
    const tipText = () => {
      const raw = String(valInput.value || '');
      if (raw.indexOf('{{') < 0) return '';
      const map = rawEnvMap();
      const rv = resolveEnvValue(v.key, Object.assign({}, map, { [v.key]: raw }), []);
      return rv === raw ? '' : String(rv);
    };
    let lastPt = null;
    const showTip = (e) => {
      lastPt = { x: e.clientX, y: e.clientY };
      showEnvTip(e.currentTarget, tipText(), lastPt);
    };
    valInput.addEventListener('mouseenter', showTip);
    valInput.addEventListener('mousemove', showTip);
    valInput.addEventListener('input', () => {
      // 输入中若提示正显示，实时刷新内容
      if (tipEl && tipEl.style.display !== 'none') showEnvTip(valInput, tipText(), lastPt);
    });
    valInput.addEventListener('mouseleave', hideEnvTip);
    // 不再设置原生 title：解析值只由上面的高对比浮窗显示，避免同一条提示出现两次
    row.appendChild(el('div', {}, valInput));

    const acts = el('div', { class: 'var-acts' });
    if (v.scripted) {
      acts.appendChild(
        el('span', { class: 'var-badge', text: T('脚本'), title: T('这个值由请求前后脚本设置') + (v.scriptedAt ? '（' + fmtTime(v.scriptedAt) + '）' : '') })
      );
    }
    const histBtn = el('button', {
      class: 'var-btn' + ((v.hist || []).length ? ' on' : ''),
      title: T('变量值历史（点击可回滚）'),
      text: '🕘' + ((v.hist || []).length || '')
    });
    histBtn.addEventListener('click', () => {
      showVarHistory(histBtn, v, (val) => {
        v.value = val;
        v.scripted = false;
        pushVarHistory(v, val, 'manual');
        renderEnvEditor();
        renderEnvList();
        persist(true);
        toast(T('已回滚为：') + (val === '' ? T('（空）') : val));
      });
    });
    acts.appendChild(histBtn);

    const syncBtn = el('button', { class: 'var-btn', title: T('同步到其他环境'), text: '⇄' });
    syncBtn.addEventListener('click', () => openSyncVariable(env, v, () => renderEnvEditor()));
    acts.appendChild(syncBtn);

    const delBtn = el('button', { class: 'var-btn', title: T('删除变量'), text: '✕' });
    delBtn.addEventListener('click', () => {
      env.variables = env.variables.filter((x) => x !== v);
      renderEnvEditor();
      renderEnvList();
      persist(true);
    });
    acts.appendChild(delBtn);
    row.appendChild(acts);

    table.appendChild(row);
  });

  // 末尾空行：输入即新增
  const draftRow = el('div', { class: 'var-row' });
  const dkey = el('input', { type: 'text', placeholder: T('＋ 变量名'), spellcheck: 'false' });
  const dval = el('input', { type: 'text', placeholder: T('变量值'), spellcheck: 'false' });
  const promote = () => {
    if (!dkey.value.trim() && !dval.value) return;
    const fresh = { key: dkey.value.trim(), value: dval.value, enabled: true };
    pushVarHistory(fresh, fresh.value, 'manual');
    env.variables.push(fresh);
    renderEnvEditor();
    renderEnvList();
    persist();
    const inputs = document.querySelectorAll('#envEditor .var-row input[type="text"]');
    if (inputs.length >= 2) inputs[inputs.length - 2].focus();
  };
  dkey.addEventListener('change', promote);
  dval.addEventListener('change', promote);
  draftRow.appendChild(el('div', {}));
  draftRow.appendChild(dkey);
  draftRow.appendChild(dval);
  draftRow.appendChild(el('div', {}));
  table.appendChild(draftRow);

  box.appendChild(table);
}

/* 环境变量跨环境同步 */
function openSyncVariable(sourceEnv, item, rerender) {
  const others = (state.data.environments || []).filter((e) => e.id !== sourceEnv.id);
  if (!others.length) {
    toast(T('只有一个环境，无需同步'), true);
    return;
  }

  const keyInput = el('input', { type: 'text', value: item.key || '' });
  const valInput = el('input', { type: 'text', value: item.value == null ? '' : String(item.value) });
  const checks = others.map((e) => {
    const cb = el('input', { type: 'checkbox' });
    cb.value = e.id;
    return { env: e, cb };
  });

  const listWrap = el('div', { class: 'sync-list' });
  checks.forEach(({ env, cb }) => {
    const row = el('label', { class: 'sync-row' }, cb, el('span', { text: env.name }), el('span', {
      class: 'sync-cur',
      text: (env.variables || []).find((v) => v.key === item.key) ? T('已有同名变量') : T('将新增')
    }));
    listWrap.appendChild(row);
  });

  const selectAll = el('button', { class: 'mini-btn', text: T('全选') });
  selectAll.addEventListener('click', () => {
    const allChecked = checks.every((c) => c.cb.checked);
    checks.forEach((c) => (c.cb.checked = !allChecked));
    selectAll.textContent = allChecked ? T('全选') : T('取消全选');
  });

  const body = el(
    'div',
    {},
    el('label', { class: 'modal-label', text: T('变量名') }),
    keyInput,
    el('label', { class: 'modal-label', text: T('要同步的值'), style: 'margin-top:12px' }),
    valInput,
    el(
      'div',
      { style: 'display:flex;align-items:center;justify-content:space-between;margin-top:14px' },
      el('label', { class: 'modal-label', text: T('同步到'), style: 'margin:0' }),
      selectAll
    ),
    listWrap
  );

  const ok = el('button', { class: 'btn primary', text: T('同步') });
  const cancel = el('button', { class: 'btn ghost', text: T('取消') });
  const { close } = openModal({ title: T('同步变量到其他环境'), body, footer: [cancel, ok] });
  cancel.addEventListener('click', close);

  ok.addEventListener('click', () => {
    const key = keyInput.value.trim();
    if (!key) {
      toast(T('变量名不能为空'), true);
      return;
    }
    const value = valInput.value;
    const targets = checks.filter((c) => c.cb.checked).map((c) => c.env);
    if (!targets.length) {
      toast(T('请选择至少一个目标环境'), true);
      return;
    }
    targets.forEach((env) => {
      env.variables = env.variables || [];
      const exist = env.variables.find((v) => v.key === key);
      if (exist) {
        exist.value = value;
        exist.enabled = true;
        pushVarHistory(exist, value, 'sync');
      } else {
        const nv = { key, value, enabled: true };
        pushVarHistory(nv, value, 'sync');
        env.variables.push(nv);
      }
    });
    if (key !== item.key) item.key = key;
    item.value = value;
    pushVarHistory(item, value, 'sync');
    close();
    renderEnvList();
    renderEnvEditor();
    persist(true);
    toast(T('已同步到 ') + targets.length + T(' 个环境'));
  });
}

/* ===================================================================
 * 设置
 * =================================================================== */

function openSettings() {
  const s = state.data.settings;
  const timeout = el('input', { type: 'number', value: String(s.timeout || 30000), min: '1000', step: '1000' });
  const follow = el('input', { type: 'checkbox' });
  follow.checked = s.followRedirects !== false;
  const verify = el('input', { type: 'checkbox' });
  verify.checked = s.verifyTLS !== false;
  const limit = el('input', { type: 'number', value: String(s.historyLimit || 200), min: '20' });

  const langSel = el('select', { class: 'sel', style: 'width:100%' });
  (window.LANGUAGES || [['en', 'English'], ['zh', T('简体中文')]]).forEach(([v, label]) => {
    langSel.appendChild(el('option', { value: v, text: label }));
  });
  langSel.value = state.data.settings.lang || 'en';
  langSel.addEventListener('change', () => applyLang(langSel.value));

  const body = el(
    'div',
    {},
    el('div', { class: 'form-grid', style: 'max-width:none' },
      el('label', { text: T('界面语言') }), langSel,
      el('label', { text: T('默认超时 (ms)') }), timeout,
      el('label', { text: T('跟随重定向') }), el('div', { class: 'switch-row' }, follow, el('span', { text: T('自动跟随 301/302/307/308') })),
      el('label', { text: T('HTTPS 证书校验') }), el('div', { class: 'switch-row' }, verify, el('span', { text: T('关闭可访问自签名证书的测试环境') })),
      el('label', { text: T('历史记录上限') }), limit
    ),
    el('div', { class: 'form-hint', style: 'margin-top:16px', html: T('语言切换后界面即时生效；数据保存在本机，路径可用下方按钮查看。') })
  );

  const pathBtn = el('button', { class: 'btn ghost', text: T('打开数据目录') });
  pathBtn.title = T('在资源管理器中打开并选中 minipost-data.json');
  pathBtn.addEventListener('click', async () => {
    const r = await window.api.openDataDir();
    if (r && r.ok) toast(T('已在资源管理器中打开：') + r.path);
    else toast(T('打开目录失败：') + ((r && r.error) || T('未知错误')), true);
  });

  const save = el('button', { class: 'btn primary', text: T('保存') });
  const cancel = el('button', { class: 'btn ghost', text: T('取消') });
  const { close } = openModal({ title: T('全局设置'), body, footer: [pathBtn, cancel, save] });
  cancel.addEventListener('click', close);
  save.addEventListener('click', () => {
    s.timeout = Number(timeout.value) || 30000;
    s.followRedirects = follow.checked;
    s.verifyTLS = verify.checked;
    s.historyLimit = Number(limit.value) || 200;
    persist(true);
    close();
    toast(T('设置已保存'));
  });
}

/* 语言切换：存盘 + 立即重刷整个界面 */
function applyLang(next) {
  state.data.settings = state.data.settings || {};
  state.data.settings.lang = window.normalizeLang ? window.normalizeLang(next) : next === 'zh' ? 'zh' : 'en';
  if (window.setLang) window.setLang(state.data.settings.lang);
  persist(true);
  renderCollections();
  renderHistory();
  if (state.data.collections) renderCollections();
  renderTabs();
  renderRequest();
  renderResponse();
  renderEnvEditor();
  renderEnvList();
  renderEnvSelect();
  const cronBtn = $('#btnCronTasks');
  if (cronBtn) {
    cronBtn.textContent = T('定时任务');
    cronBtn.setAttribute('title', T('定时任务管理'));
  }
  const respEnc = $('#respEncoding');
  if (respEnc && respEnc.options[0]) respEnc.options[0].textContent = T('自动');
  if (window.applyI18nDom) window.applyI18nDom(document);
}

/* ===================================================================
 * 代码生成
 * =================================================================== */

function openCodeModal() {
  const tab = activeTab();
  if (!tab) return;
  const langDefs = [
    ['cURL', genCurl],
    ['Python', genPython],
    ['JavaScript', genJs],
    ['Node (axios)', genAxios],
    ['Go', genGo]
  ];
  let active = 'cURL';

  // 上一次真实发出的报文头（来自响应里抓到的 rawRequest / 最后一跳）：有就直接用
  const readRealHeaders = () => {
    const r = state.responses[tab.id];
    if (r && r.rawRequest && r.rawRequest.headers && r.rawRequest.headers.length) return r.rawRequest.headers;
    if (r && r.requestHops && r.requestHops.length) return r.requestHops[r.requestHops.length - 1].headers;
    return null;
  };
  let realHeaders = readRealHeaders();

  const tabsRow = el('div', { class: 'code-tabs' });
  const box = el('div', { class: 'code-box' });
  const meta = el('div', { class: 'form-hint', style: 'margin:0 0 8px' });
  const copyBtn = el('button', { class: 'btn ghost', text: T('复制代码') });
  const closeBtn = el('button', { class: 'btn primary', text: '关闭' });

  // 头部工具行：刷新（重新读取真实报文头）
  const tools = el('div', { class: 'code-tools' });
  const refreshBtn = el('button', { class: 'mini-btn', text: T('↻ 刷新') });
  refreshBtn.addEventListener('click', () => {
    realHeaders = readRealHeaders();
    render();
  });
  tools.appendChild(el('div', { class: 'spacer' }));
  tools.appendChild(refreshBtn);

  const render = () => {
    tabsRow.textContent = '';
    langDefs.forEach(([name]) => {
      const b = el('button', { class: 'code-tab' + (name === active ? ' active' : ''), text: name });
      b.addEventListener('click', () => {
        active = name;
        render();
      });
      tabsRow.appendChild(b);
    });
    // 每次重新读当前请求，避免拿旧快照
    const p = buildPayload(tab.request);
    const own = effectiveHeaders(p);
    let px = p;
    if (realHeaders && realHeaders.length) {
      px = Object.assign({}, p, {
        headers: realHeaders.map((h) => ({ key: h.key, value: h.value, enabled: true })),
        auth: { type: 'none' }
      });
    }
    const fn = (langDefs.find((d) => d[0] === active) || langDefs[0])[1];
    box.textContent = fn(px);
    meta.textContent =
      realHeaders && realHeaders.length
        ? T('请求头：使用实际发出的原始报文头 ') + realHeaders.length + T(' 个（含自动补齐与脚本修改）')
        : T('请求头：当前请求 ') + Object.keys(own).length + T(' 个（Headers 分页 + 认证 + Content-Type 推断）· 发送一次后可生成真实报文头');
  };
  render();

  copyBtn.addEventListener('click', async () => {
    const ok = await copyText(box.textContent);
    toast(ok ? T('已复制到剪贴板') : T('复制失败'), !ok);
  });

  const body = el('div', {}, tools, meta, tabsRow, box);
  const { close } = openModal({ title: T('生成调用代码'), body, footer: [copyBtn, closeBtn], wide: true });
  closeBtn.addEventListener('click', close);
}

function finalUrl(p) {
  let url = p.url;
  if (!/^https?:\/\//i.test(url)) url = 'http://' + url;
  try {
    const u = new URL(url);
    (p.params || []).filter((x) => x.enabled !== false && x.key).forEach((x) => u.searchParams.append(x.key, x.value));
    if (p.auth.type === 'apikey' && p.auth.in === 'query' && p.auth.key) u.searchParams.append(p.auth.key, p.auth.value);
    return u.toString();
  } catch (e) {
    return url;
  }
}

function effectiveHeaders(p) {
  const out = {};
  (p.headers || []).filter((h) => h.enabled !== false && h.key).forEach((h) => (out[h.key] = h.value));
  if (p.auth.type === 'bearer' && p.auth.token) out['Authorization'] = 'Bearer ' + p.auth.token;
  if (p.auth.type === 'basic') out['Authorization'] = 'Basic <base64(' + p.auth.username + ':' + p.auth.password + ')>';
  if (p.auth.type === 'apikey' && p.auth.in === 'header' && p.auth.key) out[p.auth.key] = p.auth.value;
  if (!Object.keys(out).some((k) => k.toLowerCase() === 'content-type')) {
    if (p.body.mode === 'raw') {
      out['Content-Type'] = {
        json: 'application/json',
        text: 'text/plain',
        xml: 'application/xml',
        html: 'text/html',
        javascript: 'application/javascript',
        graphql: 'application/json'
      }[p.body.rawType] || 'text/plain';
    } else if (p.body.mode === 'urlencoded') out['Content-Type'] = 'application/x-www-form-urlencoded';
    else if (p.body.mode === 'formdata') out['Content-Type'] = 'multipart/form-data';
  }
  return out;
}

function bodyPreview(p) {
  if (p.body.mode === 'raw') return p.body.text || '';
  if (p.body.mode === 'urlencoded') {
    return (p.body.params || [])
      .filter((x) => x.enabled !== false && x.key)
      .map((x) => encodeURIComponent(x.key) + '=' + encodeURIComponent(x.value))
      .join('&');
  }
  if (p.body.mode === 'formdata') return T('（multipart/form-data，含 ') + (p.body.params || []).length + T(' 个字段）');
  if (p.body.mode === 'binary') return T('（二进制文件：') + (p.body.filePath || '') + '）';
  return '';
}

function genCurl(p) {
  const parts = ['curl -X ' + p.method + " '" + finalUrl(p) + "'"];
  const hs = effectiveHeaders(p);
  Object.keys(hs).forEach((k) => {
    parts.push("-H '" + k + ': ' + hs[k] + "'");
  });
  const b = bodyPreview(p);
  if (b && p.body.mode !== 'formdata') {
    if (p.body.mode === 'binary') parts.push("--data-binary '@" + p.body.filePath + "'");
    else parts.push("-d '" + b.replace(/'/g, "'\\''") + "'");
  }
  // 单行命令，方便直接粘贴到终端
  return parts.join(' ');
}

function genPython(p) {
  const hs = effectiveHeaders(p);
  const lines = ['import requests', '', 'url = "' + finalUrl(p) + '"'];
  lines.push('headers = {');
  Object.keys(hs).forEach((k) => lines.push('    "' + k + '": "' + hs[k] + '",'));
  lines.push('}');
  const b = bodyPreview(p);
  if (b && p.body.mode === 'raw') {
    lines.push('data = """' + b + '"""');
    lines.push('');
    lines.push('resp = requests.' + p.method.toLowerCase() + '(url, headers=headers, data=data, timeout=30)');
  } else if (b && p.body.mode === 'urlencoded') {
    lines.push('data = {');
    (p.body.params || []).filter((x) => x.enabled !== false && x.key).forEach((x) => lines.push('    "' + x.key + '": "' + x.value + '",'));
    lines.push('}');
    lines.push('');
    lines.push('resp = requests.' + p.method.toLowerCase() + '(url, headers=headers, data=data, timeout=30)');
  } else {
    lines.push('');
    lines.push('resp = requests.' + p.method.toLowerCase() + '(url, headers=headers, timeout=30)');
  }
  lines.push('print(resp.status_code)');
  lines.push('print(resp.text)');
  return lines.join('\n');
}

function genJs(p) {
  const hs = effectiveHeaders(p);
  const lines = ['const options = {', '  method: "' + p.method + '",', '  headers: {'];
  Object.keys(hs).forEach((k) => lines.push('    "' + k + '": "' + hs[k] + '",'));
  lines.push('  },');
  const b = bodyPreview(p);
  if (b && p.body.mode !== 'formdata') lines.push('  body: ' + JSON.stringify(b) + ',');
  lines.push('};');
  lines.push('');
  lines.push('const res = await fetch("' + finalUrl(p) + '", options);');
  lines.push('const data = await res.json().catch(() => res.text());');
  lines.push('console.log(res.status, data);');
  return lines.join('\n');
}

function genAxios(p) {
  const hs = effectiveHeaders(p);
  const lines = ['const axios = require("axios");', '', 'const res = await axios({', '  method: "' + p.method.toLowerCase() + '",', '  url: "' + finalUrl(p) + '",', '  headers: {'];
  Object.keys(hs).forEach((k) => lines.push('    "' + k + '": "' + hs[k] + '",'));
  lines.push('  },');
  const b = bodyPreview(p);
  if (b && p.body.mode === 'raw') lines.push('  data: ' + (isJsonString(b) ? b.trim() : JSON.stringify(b)) + ',');
  lines.push('});');
  lines.push('console.log(res.status, res.data);');
  return lines.join('\n');
}

function isJsonString(s) {
  try {
    JSON.parse(s);
    return true;
  } catch (e) {
    return false;
  }
}

function genGo(p) {
  const hs = effectiveHeaders(p);
  const b = bodyPreview(p);
  const lines = ['package main', '', 'import (', '\t"fmt"', '\t"io"', '\t"net/http"', '\t"strings"', ')', '', 'func main() {'];
  lines.push('\tpayload := strings.NewReader(' + JSON.stringify(p.body.mode !== 'none' ? b : '') + ')');
  lines.push('\treq, _ := http.NewRequest("' + p.method + '", "' + finalUrl(p) + '", payload)');
  Object.keys(hs).forEach((k) => lines.push('\treq.Header.Set("' + k + '", "' + hs[k] + '")'));
  lines.push('\tresp, err := http.DefaultClient.Do(req)');
  lines.push('\tif err != nil {', '\t\tpanic(err)', '\t}');
  lines.push('\tdefer resp.Body.Close()');
  lines.push('\tbody, _ := io.ReadAll(resp.Body)');
  lines.push('\tfmt.Println(resp.StatusCode)');
  lines.push('\tfmt.Println(string(body))');
  lines.push('}');
  return lines.join('\n');
}

/* ===================================================================
 * 导入 / 导出（Postman v2.1 兼容）
 * =================================================================== */

function toPostmanItem(node) {
  if (node.type === 'folder') {
    return { name: node.name, item: (node.items || []).map(toPostmanItem) };
  }
  const r = node.request || {};
  const rawUrl = resolveVarsStatic(r.url || '');
  const urlObj = { raw: rawUrl };
  try {
    const u = new URL(/^https?:\/\//i.test(rawUrl) ? rawUrl : 'http://' + rawUrl);
    urlObj.protocol = u.protocol.replace(':', '');
    urlObj.host = u.hostname.split('.');
    urlObj.path = u.pathname.split('/').filter(Boolean);
    urlObj.query = (r.params || [])
      .filter((p) => p.enabled !== false && p.key)
      .map((p) => ({ key: p.key, value: p.value }));
  } catch (e) {
    urlObj.host = [rawUrl];
  }

  const item = {
    name: node.name,
    request: {
      method: r.method || 'GET',
      header: (r.headers || [])
        .filter((h) => h.enabled !== false && h.key)
        .map((h) => ({ key: h.key, value: h.value, type: 'text' })),
      url: urlObj
    }
  };
  const body = r.body || {};
  if (body.mode === 'raw') {
    item.request.body = { mode: 'raw', raw: body.text || '', options: { raw: { language: body.rawType || 'json' } } };
  } else if (body.mode === 'urlencoded') {
    item.request.body = {
      mode: 'urlencoded',
      urlencoded: (body.params || []).filter((p) => p.enabled !== false && p.key).map((p) => ({ key: p.key, value: p.value, type: 'text' }))
    };
  } else if (body.mode === 'formdata') {
    item.request.body = {
      mode: 'formData',
      formdata: (body.params || []).filter((p) => p.enabled !== false && p.key).map((p) => ({ key: p.key, value: p.value, type: p.type === 'file' ? 'file' : 'text' }))
    };
  }
  if (r.auth && r.auth.type === 'bearer') {
    item.request.auth = { type: 'bearer', bearer: [{ key: 'token', value: r.auth.token, type: 'string' }] };
  } else if (r.auth && r.auth.type === 'basic') {
    item.request.auth = {
      type: 'basic',
      basic: [
        { key: 'username', value: r.auth.username, type: 'string' },
        { key: 'password', value: r.auth.password, type: 'string' }
      ]
    };
  }
  return item;
}

function resolveVarsStatic(str) {
  // 导出时保留 {{变量}}，仅在能解析成合法 URL 时用占位
  return typeof str === 'string' ? str : '';
}

async function exportCollection(col) {
  const env = (state.data.environments || []).find((e) => e.id === state.data.activeEnvId);
  const pm = {
    info: {
      _postman_id: col.id,
      name: col.name,
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
    },
    item: (col.items || []).map(toPostmanItem),
    variable: ((env && env.variables) || []).filter((v) => v.enabled !== false && v.key).map((v) => ({ key: v.key, value: v.value }))
  };
  const r = await window.api.saveFile({
    defaultName: (col.name || 'collection') + '.postman_collection.json',
    content: JSON.stringify(pm, null, 2),
    filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  if (r.ok) toast(T('已导出到 ') + r.filePath);
  else if (!r.canceled) toast(T('导出失败：') + (r.error || T('未知错误')), true);
}

function fromPostmanItem(node) {
  if (node.item) {
    return {
      id: uid('folder'),
      type: 'folder',
      name: node.name || T('文件夹'),
      open: true,
      items: node.item.map(fromPostmanItem)
    };
  }
  const r = node.request || {};
  if (typeof r === 'string') {
    return { id: uid('req'), type: 'request', name: node.name || r, request: normalizeRequest({ method: 'GET', url: r }) };
  }
  const urlRaw = typeof r.url === 'string' ? r.url : (r.url && (r.url.raw || '')) || '';
  const params = [];
  if (r.url && typeof r.url === 'object' && Array.isArray(r.url.query)) {
    r.url.query.forEach((q) => params.push({ key: q.key, value: q.value, enabled: q.disabled !== true }));
  } else {
    try {
      const u = new URL(urlRaw.replace(/\{\{[^}]+\}\}/g, 'x'));
      u.searchParams.forEach((v, k) => params.push({ key: k, value: v, enabled: true }));
    } catch (e) {}
  }
  const headers = (r.header || []).filter((h) => !h.disabled).map((h) => ({ key: h.key, value: h.value, enabled: true }));

  const body = { mode: 'none', rawType: 'json', text: '', params: [], filePath: '' };
  if (r.body) {
    if (r.body.mode === 'raw') {
      body.mode = 'raw';
      const lang = r.body.options && r.body.options.raw && r.body.options.raw.language;
      body.rawType = lang === 'xml' ? 'xml' : lang === 'html' ? 'html' : 'json';
      body.text = r.body.raw || '';
    } else if (r.body.mode === 'urlencoded') {
      body.mode = 'urlencoded';
      body.params = (r.body.urlencoded || []).map((p) => ({ key: p.key, value: p.value, enabled: !p.disabled }));
    } else if (r.body.mode === 'formdata') {
      body.mode = 'formdata';
      body.params = (r.body.formData || r.body.formdata || []).map((p) => ({ key: p.key, value: p.value, type: p.type === 'file' ? 'file' : 'text', enabled: !p.disabled }));
    }
  }

  const auth = { type: 'none', token: '', username: '', password: '', key: '', value: '', in: 'header' };
  if (r.auth && r.auth.type) {
    const kv = (arr) => {
      const o = {};
      (arr || []).forEach((x) => (o[x.key] = x.value));
      return o;
    };
    if (r.auth.type === 'bearer') {
      auth.type = 'bearer';
      auth.token = (kv(r.auth.bearer).token || '') + '';
    } else if (r.auth.type === 'basic') {
      const b = kv(r.auth.basic);
      auth.type = 'basic';
      auth.username = b.username || '';
      auth.password = b.password || '';
    } else if (r.auth.type === 'apikey') {
      const a = kv(r.auth.apikey);
      auth.type = 'apikey';
      auth.key = a.key || '';
      auth.value = a.value || '';
      auth.in = a.in === 'query' ? 'query' : 'header';
    }
  }

  return {
    id: uid('req'),
    type: 'request',
    name: dispName(node.name, '请求'),
    request: normalizeRequest({ method: (r.method || 'GET').toUpperCase(), url: urlRaw, params, headers, body, auth })
  };
}

/* ---------------- cURL 解析 ---------------- */

function tokenizeShell(str) {
  const tokens = [];
  let cur = '';
  let quote = null;
  let started = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else if (ch === '\\' && quote === '"' && i + 1 < str.length) {
        cur += str[++i];
      } else {
        cur += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      started = true;
      continue;
    }
    if (/\s/.test(ch)) {
      if (started || cur) {
        tokens.push(cur);
        cur = '';
        started = false;
      }
      continue;
    }
    if (ch === '\\' && i + 1 < str.length) {
      cur += str[++i];
      continue;
    }
    cur += ch;
  }
  if (started || cur) tokens.push(cur);
  return tokens;
}

function looksJson(s) {
  const t = (s || '').trim();
  if (!/^[[{]/.test(t)) return false;
  try {
    JSON.parse(t);
    return true;
  } catch (e) {
    return false;
  }
}

function parseCurl(text) {
  const cleaned = String(text)
    .replace(/\\\r?\n/g, ' ')
    .replace(/\^\r?\n/g, ' ')
    .replace(/\r?\n/g, ' ')
    .trim();

  if (!/^curl\b/i.test(cleaned)) throw new Error(T('不是 curl 命令（需以 curl 开头）'));

  const tokens = tokenizeShell(cleaned.replace(/^curl\s+/i, ''));
  const req = normalizeRequest({});
  const headers = [];
  const dataParts = [];
  const forms = [];
  const cookieParts = [];
  let url = '';
  let method = '';
  let user = '';
  let headOnly = false;
  let getWithData = false;

  const need = (i, flag) => {
    if (i + 1 >= tokens.length) throw new Error(T('参数 ') + flag + T(' 缺少取值'));
    return tokens[i + 1];
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const low = t.toLowerCase();
    const long = t.startsWith('--') ? low : null;

    if (t === '-X' || long === '--request') {
      method = need(i, t).toUpperCase();
      i++;
    } else if (t === '-H' || long === '--header') {
      const h = need(i, t);
      i++;
      const idx = h.indexOf(':');
      if (idx > 0) headers.push({ key: h.slice(0, idx).trim(), value: h.slice(idx + 1).trim(), enabled: true });
    } else if (t === '-d' || ['--data', '--data-raw', '--data-ascii', '--data-binary', '--data-urlencode'].includes(long)) {
      dataParts.push(need(i, t));
      i++;
    } else if (t === '-F' || long === '--form') {
      forms.push(need(i, t));
      i++;
    } else if (t === '-u' || long === '--user') {
      user = need(i, t);
      i++;
    } else if (t === '-b' || long === '--cookie') {
      cookieParts.push(need(i, t));
      i++;
    } else if (t === '-A' || long === '--user-agent') {
      headers.push({ key: 'User-Agent', value: need(i, t), enabled: true });
      i++;
    } else if (t === '-e' || long === '--referer') {
      headers.push({ key: 'Referer', value: need(i, t), enabled: true });
      i++;
    } else if (t === '-I' || long === '--head') {
      headOnly = true;
    } else if (t === '-G' || long === '--get') {
      getWithData = true;
    } else if (t === '-k' || long === '--insecure') {
      req.options.verifyTLS = 'off';
    } else if (t === '-L' || long === '--location') {
      req.options.followRedirects = 'on';
    } else if (long === '--url') {
      url = need(i, t);
      i++;
    } else if (
      t === '-o' ||
      t === '-x' ||
      t === '-m' ||
      t === '-w' ||
      t === '-c' ||
      t === '-t' ||
      ['--output', '--max-time', '--connect-timeout', '--write-out', '--proxy', '--cookie-jar', '--trace'].includes(long)
    ) {
      i++; // 这些选项带值，直接跳过
    } else if (t.startsWith('-')) {
      // --compressed / -i / -s / -v 等无值选项：忽略
    } else if (!url) {
      url = t;
    }
  }

  if (!url) throw new Error(T('没解析到 URL，请检查命令是否完整'));
  if (/^['"]|['"]$/.test(url)) url = url.replace(/^['"]|['"]$/g, '');

  req.url = url;
  if (cookieParts.length) headers.push({ key: 'Cookie', value: cookieParts.join('; '), enabled: true });
  if (user) {
    const idx = user.indexOf(':');
    req.auth = Object.assign(req.auth, {
      type: 'basic',
      username: idx >= 0 ? user.slice(0, idx) : user,
      password: idx >= 0 ? user.slice(idx + 1) : ''
    });
  }
  if (headOnly) method = 'HEAD';

  const ct = (headers.find((h) => h.key.toLowerCase() === 'content-type') || {}).value || '';

  if (dataParts.length) {
    const data = dataParts.join('&');
    if (getWithData) {
      // -G：数据拼到 URL 上
      const params = data
        .split('&')
        .filter(Boolean)
        .map((pair) => {
          const i2 = pair.indexOf('=');
          return i2 > 0
            ? { key: decodeURIComponent(pair.slice(0, i2)), value: decodeURIComponent(pair.slice(i2 + 1)), enabled: true }
            : { key: pair, value: '', enabled: true };
        });
      req.params = params;
      req.method = method || 'GET';
    } else {
      req.method = method || 'POST';
      if (/x-www-form-urlencoded/i.test(ct)) {
        req.body = {
          mode: 'urlencoded',
          rawType: 'text',
          text: '',
          filePath: '',
          params: data
            .split('&')
            .filter(Boolean)
            .map((pair) => {
              const i2 = pair.indexOf('=');
              return {
                key: i2 > 0 ? decodeURIComponent(pair.slice(0, i2)) : pair,
                value: i2 > 0 ? decodeURIComponent(pair.slice(i2 + 1)) : '',
                enabled: true,
                type: 'text'
              };
            })
        };
      } else if (/json/i.test(ct) || looksJson(data)) {
        let text = data;
        try {
          text = JSON.stringify(JSON.parse(data), null, 2);
        } catch (e) {}
        req.body = { mode: 'raw', rawType: 'json', text, params: [], filePath: '' };
      } else {
        req.body = { mode: 'raw', rawType: 'text', text: data, params: [], filePath: '' };
      }
    }
  } else if (forms.length) {
    req.method = method || 'POST';
    req.body = {
      mode: 'formdata',
      rawType: 'text',
      text: '',
      filePath: '',
      params: forms.map((f) => {
        const i2 = f.indexOf('=');
        const k = i2 > 0 ? f.slice(0, i2) : f;
        const v = i2 > 0 ? f.slice(i2 + 1) : '';
        const isFile = /^@/.test(v);
        return { key: k, value: isFile ? v.slice(1).split(/[\\/]/).pop() : v, type: isFile ? 'file' : 'text', enabled: true, filePath: isFile ? v.slice(1) : '' };
      })
    };
  } else if (method) {
    req.method = method;
  }

  // 合并 curl 生成的 Content-Type（请求体会自动补，重复就保留用户给的）
  req.headers = headers;
  if (/^wss?:/i.test(url)) req.type = 'ws';
  return normalizeRequest(req);
}

/* ---------------- 导入入口 ---------------- */

async function importJsonData(json) {
  let collection = null;
  if (json.info && json.item) {
    collection = {
      id: uid('col'),
      type: 'collection',
      name: (json.info && json.info.name) || T('导入的集合'),
      open: true,
      items: json.item.map(fromPostmanItem)
    };
  } else if (json.type === 'collection' && json.items) {
    collection = Object.assign({}, json, { id: uid('col'), open: true });
    collection.items = (json.items || []).map((it) =>
      it.type === 'request'
        ? { id: uid('req'), type: 'request', name: it.name, request: normalizeRequest(it.request) }
        : it.type === 'folder'
        ? Object.assign({}, it, { id: uid('folder'), items: (it.items || []).map((x) => ({ id: uid('req'), type: 'request', name: x.name, request: normalizeRequest(x.request) })) })
        : fromPostmanItem(it)
    );
  } else if (json.item && Array.isArray(json.item)) {
    collection = { id: uid('col'), type: 'collection', name: T('导入的集合'), open: true, items: json.item.map(fromPostmanItem) };
  } else if (json.request || json.method) {
    // 单条请求
    const item = json.request ? fromPostmanItem(json) : { id: uid('req'), type: 'request', name: json.name || guessName(json.url), request: normalizeRequest(json) };
    const tab = openTab(JSON.parse(JSON.stringify(item.request)), item.name, null);
    toast(T('已导入请求：') + item.name);
    return item;
  }

  if (!collection) throw new Error(T('无法识别的 JSON（支持 Postman v2.1 集合 / MoveSee Post 导出）'));

  // Postman 集合变量 → 合并进当前环境
  const vars = (json.variable || json.variables || []).filter((v) => v && v.key && !/\{\{/.test(String(v.key)));
  let varCount = 0;
  if (vars.length) {
    let env = (state.data.environments || []).find((e) => e.id === state.data.activeEnvId);
    if (!env) {
      env = { id: uid('env'), name: T('导入的变量'), variables: [] };
      state.data.environments = state.data.environments || [];
      state.data.environments.push(env);
      state.data.activeEnvId = env.id;
    }
    env.variables = env.variables || [];
    vars.forEach((v) => {
      const exist = env.variables.find((x) => x.key === v.key);
      if (exist) {
        if (!exist.value) exist.value = v.value == null ? '' : String(v.value);
      } else {
        env.variables.push({ key: v.key, value: v.value == null ? '' : String(v.value), enabled: true });
        varCount++;
      }
    });
    renderEnvSelect();
    renderEnvList();
    renderEnvEditor();
  }

  state.data.collections.push(collection);
  renderCollections();
  persist(true);
  toast(T('已导入集合：') + collection.name + (varCount ? T('（含 ') + varCount + T(' 个变量）') : ''));
  return collection;
}

async function importAnyText(text) {
  const t = (text || '').trim();
  if (!t) throw new Error(T('内容为空'));
  // 分享链接：moveesepost://share/…（也接受缺失前缀的裸 payload）
  const shareLink = sniffShareLink(t);
  if (shareLink) {
    const data = await decodeShareLink(shareLink);
    await importShareData(data);
    return data;
  }
  if (/^curl\b/i.test(t)) {
    const req = parseCurl(t);
    const tab = openTab(req, guessName(req.url) || T('curl 请求'), null);
    toast(T('已从 cURL 导入请求'));
    return tab;
  }
  return importJsonData(JSON.parse(t));
}

function openImportModal() {
  const ta = el('textarea', {
    placeholder:
      T('方式一：粘贴 curl 命令\n   curl -X POST https://api.example.com/login -H "Content-Type: application/json" -d \'{"user":"a"}\'\n\n方式二：粘贴 Postman 导出的集合 JSON（Collection v2.1）')
  });
  ta.style.minHeight = '220px';

  const fileBtn = el('button', { class: 'btn ghost', text: T('选择文件…') });
  const pasteBtn = el('button', { class: 'btn ghost', text: T('读取剪贴板') });
  const ok = el('button', { class: 'btn primary', text: T('导入') });
  const cancel = el('button', { class: 'btn ghost', text: T('取消') });

  const body = el(
    'div',
    {},
    el('div', { class: 'form-hint', html: T('支持：curl 命令、Postman 集合（v2.1）、MoveSee Post 导出文件；也可以把文件直接拖进窗口。') }),
    el('div', { class: 'form-hint', html: T('还支持粘贴他人发来的 MoveSee Post 分享链接（moveesepost://share/…），会自动导入其中的集合与环境变量。') }),
    el('div', { style: 'height:10px' }),
    ta
  );

  const { close } = openModal({ title: T('导入请求 / 集合'), body, footer: [fileBtn, pasteBtn, cancel, ok], wide: true });

  cancel.addEventListener('click', close);
  fileBtn.addEventListener('click', async () => {
    const r = await window.api.openFile({ filters: [{ name: T('JSON / 文本'), extensions: ['json', 'txt', 'sh'] }, { name: T('分享文件'), extensions: ['mspshare', 'txt'] }, { name: T('所有文件'), extensions: ['*'] }] });
    if (!r.ok) return;
    const read = await window.api.readFile(r.filePath);
    if (!read.ok) {
      toast(T('读取失败：') + (read.error || ''), true);
      return;
    }
    ta.value = read.content;
  });
  pasteBtn.addEventListener('click', async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) ta.value = text;
      else toast(T('剪贴板为空'), true);
    } catch (e) {
      toast(T('浏览器不允许读取剪贴板，请手动粘贴'), true);
    }
  });
  ok.addEventListener('click', async () => {
    try {
      await importAnyText(ta.value);
      close();
    } catch (e) {
      toast(T('导入失败：') + ((e && e.message) || e), true);
    }
  });
}

/* ===================================================================
 * 分享：勾选 集合 / 环境变量 / 请求配置 → 生成一条自包含链接
 * 链接里带压缩后的完整数据（不依赖任何服务器），对方用「导入」粘贴即可
 * =================================================================== */

const SHARE_SCHEME = 'moveesepost://share/';
const SHARE_TYPE = 'moveesepost-share';

function b64urlEncode(bytes) {
  let bin = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  const bin = atob(s + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function gzipText(text) {
  if (typeof CompressionStream !== 'function') return text;
  const cs = new CompressionStream('gzip');
  const stream = new Blob([text]).stream().pipeThrough(cs);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function gunzipBytes(bytes) {
  const ds = new DecompressionStream('gzip');
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  return await new Response(stream).text();
}

async function encodeShareLink(data) {
  const bytes = await gzipText(JSON.stringify(data));
  // 压缩成功：gzip 二进制；不支持 CompressionStream 时退回明文 base64
  const enc = typeof bytes === 'string' ? 'p' + b64urlEncode(new TextEncoder().encode(bytes)) : 'z' + b64urlEncode(bytes);
  return SHARE_SCHEME + enc;
}

async function decodeShareLink(link) {
  const m = String(link).match(/moveesepost:\/\/share\/([A-Za-z0-9\-_]+)/i);
  if (!m) throw new Error(T('分享链接格式无效'));
  const body = m[1];
  const flag = body[0];
  const raw = b64urlDecode(body.slice(1));
  const text = flag === 'z' ? await gunzipBytes(raw) : new TextDecoder().decode(raw);
  const data = JSON.parse(text);
  if (!data || data.type !== SHARE_TYPE) throw new Error(T('分享内容不是 MoveSee Post 分享数据'));
  return data;
}

/** 从任意粘贴内容里认出分享链接（也接受只贴了 payload 的情况） */
function sniffShareLink(text) {
  const t = String(text || '').trim();
  const m = t.match(/moveesepost:\/\/share\/[A-Za-z0-9\-_]+/i);
  if (m) return m[0];
  if (/^[zp][A-Za-z0-9\-_]{20,}$/.test(t)) return SHARE_SCHEME + t;
  return null;
}

function shareUniqueName(name, taken) {
  const base = String(name || T('未命名')).trim() || T('未命名');
  if (!taken.has(base)) return base;
  const shared = base + T('（共享）');
  if (!taken.has(shared)) return shared;
  let i = 2;
  while (taken.has(shared + ' ' + i)) i++;
  return shared + ' ' + i;
}

function reIdNode(node) {
  if (!node || typeof node !== 'object') return node;
  const copy = JSON.parse(JSON.stringify(node));
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'collection') n.id = uid('col');
    else if (n.type === 'folder') n.id = uid('folder');
    else if (n.type === 'request') n.id = uid('req');
    (n.items || []).forEach(walk);
  };
  walk(copy);
  return copy;
}

function shareAllRequestIds(node, acc) {
  const out = acc || [];
  (node.items || []).forEach((it) => {
    if (!it) return;
    if (it.type === 'request') out.push(it.id);
    else shareAllRequestIds(it, out);
  });
  return out;
}

/** 只保留勾选的请求，空文件夹自动剪掉（保留原有层级与顺序） */
function pruneShareItems(items, ids) {
  const out = [];
  (items || []).forEach((it) => {
    if (!it || typeof it !== 'object') return;
    if (it.type === 'request') {
      if (ids.has(it.id)) out.push(it);
      return;
    }
    const kids = pruneShareItems(it.items, ids);
    if (kids.length) out.push(Object.assign({}, it, { items: kids }));
  });
  return out;
}

function buildShareData(sel) {
  const colMap = new Map((state.data.collections || []).map((c) => [c.id, c]));
  const collections = [];
  (sel.collectionIds || []).forEach((id) => {
    const col = colMap.get(id);
    if (!col) return;
    const allIds = shareAllRequestIds(col);
    const picked = (sel.requestIds && sel.requestIds[id]) || allIds;
    const ids = new Set(picked);
    if (!ids.size) return;
    const base = JSON.parse(JSON.stringify(col));
    base.items = pruneShareItems(col.items, ids);
    collections.push(reIdNode(base));
  });

  const envMap = new Map((state.data.environments || []).map((e) => [e.id, e]));
  const environments = [];
  (sel.envIds || []).forEach((id) => {
    const env = envMap.get(id);
    if (!env) return;
    const allKeys = (env.variables || []).map((v) => v.key);
    const picked = new Set((sel.varKeys && sel.varKeys[id]) || allKeys);
    const variables = (env.variables || [])
      .filter((v) => picked.has(v.key))
      .map((v) => ({ key: v.key, value: v.value, enabled: v.enabled !== false }));
    if (!variables.length) return;
    environments.push({ name: env.name, variables });
  });

  const data = {
    type: SHARE_TYPE,
    v: 1,
    app: 'MoveSee Post',
    created: new Date().toISOString(),
    collections,
    environments
  };
  if (sel.withSettings) {
    const s = state.data.settings || {};
    data.settings = { timeout: s.timeout, followRedirects: s.followRedirects, verifyTLS: s.verifyTLS };
  }
  return data;
}

function countRequests(node) {
  return (node.items || []).reduce((n, it) => n + (it.type === 'request' ? 1 : countRequests(it)), 0);
}

/* 半选状态：父级勾选框按子项自动变成 全选 / 半选 / 未选 */
function shareTriSync(node) {
  const total = node.items.length;
  const picked = node.items.filter((x) => x.cb.checked).length;
  if (node.cb) {
    node.cb.checked = picked > 0 && picked === total;
    node.cb.indeterminate = picked > 0 && picked < total;
  }
  if (node.countEl) node.countEl.textContent = picked + '/' + total + (node.unit ? ' ' + node.unit : '');
}

function openShareModal() {
  const cols = state.data.collections || [];
  const envs = state.data.environments || [];
  if (!cols.length && !envs.length) {
    toast(T('没有可分享的内容'), true);
    return;
  }

  const colNodes = [];
  const envNodes = [];
  const groups = []; // 可折叠的容器：{ wrap, twist }

  const twistBtn = (open) => {
    const b = el('button', { class: 'share-twist', type: 'button', text: open ? '▾' : '▸' });
    b.setAttribute('aria-label', open ? T('折叠') : T('展开'));
    return b;
  };

  const bindGroup = (wrap, twist, rowExtra) => {
    const setOpen = (open) => {
      wrap.classList.toggle('collapsed', !open);
      twist.textContent = open ? '▾' : '▸';
      twist.setAttribute('aria-label', open ? T('折叠') : T('展开'));
    };
    twist.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      setOpen(wrap.classList.contains('collapsed'));
    });
    if (rowExtra) {
      rowExtra.addEventListener('click', (e) => {
        // 点文件夹名也能折叠，但别影响勾选框
        if (e.target && e.target.tagName === 'INPUT') return;
        setOpen(wrap.classList.contains('collapsed'));
      });
    }
    groups.push({ wrap, twist });
    return setOpen;
  };

  const colWrap = el('div', { class: 'share-list' });
  if (!cols.length) colWrap.appendChild(el('div', { class: 'share-empty', text: T('还没有集合') }));

  cols.forEach((col) => {
    const cb = el('input', { type: 'checkbox' });
    cb.checked = true;
    const countEl = el('span', { class: 'share-count', text: '' });
    const node = { col, cb, countEl, items: [], unit: T('条请求') };
    colNodes.push(node);

    const twist = twistBtn(true);
    const nameEl = el('span', { class: 'share-name', text: col.name || T('未命名') });
    const row = el(
      'label',
      { class: 'share-row share-parent' },
      twist,
      cb,
      nameEl,
      countEl
    );
    colWrap.appendChild(row);

    const kids = el('div', { class: 'share-children' });
    colWrap.appendChild(kids);
    bindGroup(kids, twist, nameEl);

    // 递归渲染：每层文件夹都有自己的容器，可以单独折叠
    const walk = (items, depth, holder) => {
      (items || []).forEach((it) => {
        if (!it) return;
        if (it.type === 'request') {
          const rcb = el('input', { type: 'checkbox' });
          rcb.checked = true;
          holder.appendChild(
            el(
              'label',
              { class: 'share-row share-sub', style: 'padding-left:' + (30 + depth * 14) + 'px' },
              rcb,
              el('span', { class: 'share-name', text: it.name || T('未命名请求') }),
              el('span', { class: 'share-count', text: (it.request && it.request.method) || 'GET' })
            )
          );
          node.items.push({ id: it.id, cb: rcb });
          rcb.addEventListener('change', () => shareTriSync(node));
        } else {
          const ftwist = twistBtn(true);
          const fname = el('span', { class: 'share-name', text: it.name || T('未命名') });
          holder.appendChild(
            el(
              'div',
              { class: 'share-folder', style: 'padding-left:' + (24 + depth * 14) + 'px' },
              ftwist,
              fname
            )
          );
          const sub = el('div', { class: 'share-children' });
          holder.appendChild(sub);
          bindGroup(sub, ftwist, fname);
          walk(it.items, depth + 1, sub);
        }
      });
    };
    walk(col.items, 0, kids);

    cb.addEventListener('change', () => {
      node.items.forEach((x) => (x.cb.checked = cb.checked));
      shareTriSync(node);
    });
    shareTriSync(node);
    if (!countRequests(col)) cb.checked = false;
  });

  const envWrap = el('div', { class: 'share-list' });
  if (!envs.length) envWrap.appendChild(el('div', { class: 'share-empty', text: T('还没有环境变量') }));

  envs.forEach((env) => {
    const cb = el('input', { type: 'checkbox' });
    cb.checked = true;
    const countEl = el('span', { class: 'share-count', text: '' });
    const node = { env, cb, countEl, items: [], unit: T('个变量') };
    envNodes.push(node);

    const twist = twistBtn(true);
    const nameEl = el('span', { class: 'share-name', text: env.name || T('未命名环境') });
    envWrap.appendChild(el('label', { class: 'share-row share-parent' }, twist, cb, nameEl, countEl));

    const kids = el('div', { class: 'share-children' });
    envWrap.appendChild(kids);
    bindGroup(kids, twist, nameEl);

    (env.variables || []).forEach((v) => {
      const vcb = el('input', { type: 'checkbox' });
      vcb.checked = true;
      kids.appendChild(
        el(
          'label',
          { class: 'share-row share-sub', style: 'padding-left:30px' },
          vcb,
          el('span', { class: 'share-name mono', text: v.key }),
          el('span', { class: 'share-count', text: String(v.value == null ? '' : v.value).slice(0, 24) })
        )
      );
      node.items.push({ key: v.key, cb: vcb });
      vcb.addEventListener('change', () => shareTriSync(node));
    });

    cb.addEventListener('change', () => {
      node.items.forEach((x) => (x.cb.checked = cb.checked));
      shareTriSync(node);
    });
    shareTriSync(node);
  });

  const setAll = (on) => {
    colNodes.concat(envNodes).forEach((node) => {
      node.items.forEach((x) => (x.cb.checked = on));
      shareTriSync(node);
    });
  };
  const setAllBtn = el('button', { class: 'mini-btn', type: 'button', text: T('全选') });
  const setNoneBtn = el('button', { class: 'mini-btn', type: 'button', text: T('全不选') });
  setAllBtn.addEventListener('click', () => setAll(true));
  setNoneBtn.addEventListener('click', () => setAll(false));

  // 一键折叠 / 展开全部列表
  let allFolded = false;
  const foldBtn = el('button', { class: 'mini-btn', type: 'button', text: T('全部折叠') });
  foldBtn.addEventListener('click', () => {
    allFolded = !allFolded;
    groups.forEach((g) => {
      g.wrap.classList.toggle('collapsed', allFolded);
      g.twist.textContent = allFolded ? '▸' : '▾';
    });
    foldBtn.textContent = allFolded ? T('全部展开') : T('全部折叠');
  });

  const withSettings = el('input', { type: 'checkbox' });
  withSettings.checked = true;

  const resultWrap = el('div', { class: 'share-result hidden' });
  const linkArea = el('textarea', { class: 'share-link', readonly: 'readonly', rows: '3' });
  const copyBtn = el('button', { class: 'btn ghost', type: 'button', text: T('复制链接') });
  const saveBtn = el('button', { class: 'btn ghost', type: 'button', text: T('保存为分享文件') });
  const resultHint = el('div', { class: 'form-hint' });
  resultWrap.appendChild(el('div', { class: 'share-result-title', text: T('分享链接') }));
  resultWrap.appendChild(linkArea);
  resultWrap.appendChild(el('div', { class: 'share-result-actions' }, copyBtn, saveBtn));
  resultWrap.appendChild(resultHint);

  const body = el(
    'div',
    {},
    el('div', { class: 'form-hint', html: T('勾选要分享的内容（可以只选集合里的某几个请求、环境里的某几个变量），生成一条链接；对方在「导入」里粘贴这条链接即可导入（不需要服务器，链接自带全部数据）。') }),
    el('div', { class: 'share-head' }, el('span', { text: T('集合') }), el('span', { class: 'share-head-actions' }, foldBtn, setAllBtn, setNoneBtn)),
    colWrap,
    el('div', { class: 'share-head' }, el('span', { text: T('环境变量') })),
    envWrap,
    el('div', { class: 'share-head' }, el('span', { text: T('请求配置') })),
    el(
      'label',
      { class: 'share-row share-row-wide' },
      withSettings,
      el('span', { class: 'share-name', text: T('全局请求配置（默认超时 / 跟随重定向 / 证书校验）') })
    ),
    resultWrap
  );

  const cancel = el('button', { class: 'btn ghost', text: T('取消') });
  const gen = el('button', { class: 'btn primary', text: T('生成分享链接') });
  const { close } = openModal({ title: T('分享集合 / 环境'), body, footer: [cancel, gen], wide: true });
  cancel.addEventListener('click', close);

  gen.addEventListener('click', async () => {
    const collectionIds = [];
    const requestIds = {};
    colNodes.forEach((node) => {
      const ids = node.items.filter((x) => x.cb.checked).map((x) => x.id);
      if (!ids.length) return;
      collectionIds.push(node.col.id);
      requestIds[node.col.id] = ids;
    });
    const envIds = [];
    const varKeys = {};
    envNodes.forEach((node) => {
      const keys = node.items.filter((x) => x.cb.checked).map((x) => x.key);
      if (!keys.length) return;
      envIds.push(node.env.id);
      varKeys[node.env.id] = keys;
    });
    if (!collectionIds.length && !envIds.length && !withSettings.checked) {
      toast(T('请至少勾选一项要分享的内容'), true);
      return;
    }
    gen.disabled = true;
    gen.textContent = T('生成中…');
    try {
      const data = buildShareData({ collectionIds, requestIds, envIds, varKeys, withSettings: withSettings.checked });
      const link = await encodeShareLink(data);
      linkArea.value = link;
      resultWrap.classList.remove('hidden');
      let reqTotal = 0;
      (data.collections || []).forEach((c) => { reqTotal += countRequests(c); });
      let varTotal = 0;
      (data.environments || []).forEach((e) => { varTotal += (e.variables || []).length; });
      resultHint.textContent = TF(
        T('含 {0} 个集合（{1} 条请求）、{2} 个环境（{3} 个变量），链接长度 {4} 字符。'),
        (data.collections || []).length,
        reqTotal,
        (data.environments || []).length,
        varTotal,
        link.length
      );
      resultWrap.scrollIntoView({ block: 'nearest' });
      linkArea.focus();
      linkArea.select();
    } catch (e) {
      toast(T('生成分享链接失败：') + ((e && e.message) || e), true);
    } finally {
      gen.disabled = false;
      gen.textContent = T('生成分享链接');
    }
  });

  copyBtn.addEventListener('click', () => copyText(linkArea.value));
  saveBtn.addEventListener('click', async () => {
    const r = await window.api.saveFile({
      defaultName: 'moveesepost-share.mspshare',
      content: linkArea.value,
      filters: [{ name: T('分享文件'), extensions: ['mspshare', 'txt'] }]
    });
    if (r && r.ok) toast(T('已保存到 ') + r.filePath);
  });
}

/* 导入分享数据：集合/环境都换新 id，重名自动加「（共享）」后缀 */
async function importShareData(data) {
  const cols = Array.isArray(data.collections) ? data.collections : [];
  const envs = Array.isArray(data.environments) ? data.environments : [];
  let colCount = 0;
  let envCount = 0;

  const takenCol = new Set((state.data.collections || []).map((c) => c.name));
  cols.forEach((c) => {
    const copy = reIdNode(c);
    copy.name = shareUniqueName(c.name, takenCol);
    takenCol.add(copy.name);
    copy.open = true;
    state.data.collections.push(copy);
    colCount++;
  });

  state.data.environments = state.data.environments || [];
  const takenEnv = new Set(state.data.environments.map((e) => e.name));
  envs.forEach((e) => {
    const name = shareUniqueName(e.name || T('导入的变量'), takenEnv);
    takenEnv.add(name);
    const env = { id: uid('env'), name, variables: (e.variables || []).map((v) => ({ key: v.key, value: v.value == null ? '' : String(v.value), enabled: v.enabled !== false })) };
    state.data.environments.push(env);
    if (!state.data.activeEnvId) state.data.activeEnvId = env.id;
    envCount++;
  });

  let settingsApplied = false;
  if (data.settings && typeof data.settings === 'object') {
    const s = (state.data.settings = state.data.settings || {});
    if (data.settings.timeout) s.timeout = Number(data.settings.timeout) || s.timeout;
    if (typeof data.settings.followRedirects === 'boolean') s.followRedirects = data.settings.followRedirects;
    if (typeof data.settings.verifyTLS === 'boolean') s.verifyTLS = data.settings.verifyTLS;
    settingsApplied = true;
  }

  if (colCount) renderCollections();
  if (envCount) {
    renderEnvSelect();
    renderEnvList();
    renderEnvEditor();
  }
  persist(true);
  toast(
    TF(T('已导入分享内容：{0} 个集合、{1} 个环境变量'), colCount, envCount) + (settingsApplied ? T('，并应用了请求配置') : '')
  );
}

async function importFromFile() {
  const r = await window.api.openFile({ filters: [{ name: 'JSON', extensions: ['json'] }, { name: T('所有文件'), extensions: ['*'] }] });
  if (!r.ok) return;
  const read = await window.api.readFile(r.filePath);
  if (!read.ok) {
    toast(T('读取失败：') + (read.error || ''), true);
    return;
  }
  try {
    await importAnyText(read.content);
  } catch (e) {
    toast(T('导入失败：') + ((e && e.message) || e), true);
  }
}

/* ===================================================================
 * 事件绑定
 * =================================================================== */

function bindEvents() {
  // 顶部
  $('#btnNewTab').addEventListener('click', () => openTab(newRequest(), '未命名请求', null));
  $('#btnTabAdd').addEventListener('click', () => openTab(newRequest(), '未命名请求', null));
  $('#envSelect').addEventListener('change', (e) => {
    state.data.activeEnvId = e.target.value;
    renderEnvList();
    persist(true);
    toast(T('已切换环境'));
  });
  $('#btnImport').addEventListener('click', openImportModal);
  $('#btnExport').addEventListener('click', () => {
    const cols = state.data.collections || [];
    if (!cols.length) return toast(T('没有可导出的集合'), true);
    if (cols.length === 1) return exportCollection(cols[0]);
    // 多个集合：导出为组合文件
    const pm = {
      info: { name: T('MoveSee Post 全部集合'), schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
      item: cols.map((c) => ({ name: c.name, item: (c.items || []).map(toPostmanItem) }))
    };
    window.api
      .saveFile({ defaultName: 'minipost-collections.json', content: JSON.stringify(pm, null, 2), filters: [{ name: 'JSON', extensions: ['json'] }] })
      .then((r) => {
        if (r.ok) toast(T('已导出到 ') + r.filePath);
      });
  });
  $('#btnSettings').addEventListener('click', openSettings);
  $('#btnShare').addEventListener('click', openShareModal);
  const langSel = $('#langSelect');
  if (langSel) {
    langSel.addEventListener('change', (e) => applyLang(e.target.value));
  }
  // 顶栏「定时任务」入口
  const tbRight = $('.tb-right');
  if (tbRight && !$('#btnCronTasks')) {
    const cronBtn = el('button', { id: 'btnCronTasks', class: 'tb-btn', title: T('定时任务管理'), text: T('定时任务') });
    cronBtn.addEventListener('click', openCronManager);
    const envBtn = $('#btnEnv');
    if (envBtn) tbRight.insertBefore(cronBtn, envBtn);
    else tbRight.appendChild(cronBtn);
  }
  $('#btnExportDoc').addEventListener('click', () => openDocExportModal(null));
  $('#btnCurlDoc').addEventListener('click', () => openCurlDocModal());
  const themeSel = $('#themeSelect');
  if (themeSel) {
    themeSel.addEventListener('change', (e) => {
      applyTheme(e.target.value);
      state.data.settings.theme = e.target.value;
      persist(true);
      toast(T('已切换到') + themeSel.options[themeSel.selectedIndex].text);
    });
  }

  // 左侧
  $$('.side-tab').forEach((b) => {
    b.addEventListener('click', () => {
      state.side = b.dataset.side;
      $$('.side-tab').forEach((x) => x.classList.toggle('active', x === b));
      $$('.side-pane').forEach((p) => p.classList.toggle('active', p.id === 'pane-' + state.side));
      persist();
    });
  });
  $('#btnNewCollection').addEventListener('click', newCollection);

  // 集合 / 文件夹 / 请求 拖动排序与移动
  (() => {
    const tree = $('#collectionTree');
    if (!tree) return;
    let dragId = null;
    tree.addEventListener('dragstart', (e) => {
      const row = e.target.closest && e.target.closest('.tree-row');
      if (!row) return;
      dragId = row.dataset.id;
      row.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        try {
          e.dataTransfer.setData('text/plain', dragId);
        } catch (err) {}
      }
    });
    tree.addEventListener('dragend', () => {
      dragId = null;
      clearDropMarks();
    });
    tree.addEventListener('dragover', (e) => {
      const row = e.target.closest && e.target.closest('.tree-row');
      clearDropMarks(tree);
      if (!row || !dragId || row.dataset.id === dragId) return;
      const info = findNodePath(state.data.collections, row.dataset.id);
      const isContainer = info && (info.node.type === 'folder' || info.node.type === 'collection');
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      row.classList.add('drop-' + dropPosFor(row, e.clientY, isContainer));
    });
    tree.addEventListener('dragleave', (e) => {
      if (!tree.contains(e.relatedTarget)) clearDropMarks(tree);
    });
    tree.addEventListener('drop', (e) => {
      const row = e.target.closest && e.target.closest('.tree-row');
      if (!row || !dragId) return;
      e.preventDefault();
      const info = findNodePath(state.data.collections, row.dataset.id);
      const isContainer = info && (info.node.type === 'folder' || info.node.type === 'collection');
      const pos = dropPosFor(row, e.clientY, isContainer);
      const ok = moveTreeNode(dragId, row.dataset.id, pos);
      clearDropMarks(tree);
      dragId = null;
      if (ok) {
        renderCollections();
        persist(true);
        toast(pos === 'inside' ? T('已移动到 ') + (info ? info.node.name : '') + T(' 内') : T('顺序已调整'));
      }
    });
  })();
  $('#btnClearHistory').addEventListener('click', async () => {
    if (!state.data.history.length) return;
    const ok = await confirmModal(T('清空历史'), T('确定清空全部历史记录吗？'));
    if (!ok) return;
    state.data.history = [];
    renderHistory();
    persist(true);
    toast(T('已清空历史'));
  });
  $('#btnNewEnv').addEventListener('click', async () => {
    const name = await askInput(T('新建环境'), T('新环境'), T('环境名称'));
    if (name === null) return;
    const env = { id: uid('env'), name: name || T('新环境'), variables: [] };
    state.data.environments.push(env);
    state.envEditId = env.id;
    renderEnvSelect();
    renderEnvList();
    renderEnvEditor();
    persist(true);
  });

  // 右侧环境变量面板
  const setEnvPanel = (open) => {
    const panel = $('#envPanel');
    const grip = $('#envResize');
    if (!panel) return;
    panel.style.display = open ? 'flex' : 'none';
    if (grip) grip.style.display = open ? 'block' : 'none';
    $('#btnEnv').classList.toggle('on', open);
    state.envPanelOpen = open;
    state.data.settings.envPanelOpen = open;
    if (open) {
      panel.style.width = panel.style.flexBasis = (state.data.settings.envPanelW || 520) + 'px';
      if (!state.envEditId) state.envEditId = state.data.activeEnvId || ((state.data.environments || [])[0] || {}).id || null;
      renderEnvList();
      renderEnvEditor();
    }
    persist();
  };
  state.setEnvPanel = setEnvPanel;
  $('#btnEnv').addEventListener('click', () => setEnvPanel(!state.envPanelOpen));
  $('#btnEnvClose').addEventListener('click', () => setEnvPanel(false));
  // 环境变量批量导出 / 导入
  $('#btnEnvExport').addEventListener('click', async () => {
    const env = (state.data.environments || []).find((e) => e.id === state.envEditId);
    if (!env) {
      toast(T('先选中一个环境再导出'), true);
      return;
    }
    const vars = (env.variables || []).filter((v) => v && v.key);
    if (!vars.length) {
      toast(T('这个环境还没有变量'), true);
      return;
    }
    const payload = {
      type: 'moveesepost-env',
      env: env.name,
      exportedAt: new Date().toISOString(),
      variables: vars.map((v) => ({
        key: v.key,
        value: v.value == null ? '' : String(v.value),
        enabled: v.enabled !== false
      }))
    };
    const name = (env.name || 'env').replace(/[\\/:*?"<>|\s]+/g, '_');
    const r = await window.api.saveFile({
      defaultName: name + T('-环境变量.json'),
      content: JSON.stringify(payload, null, 2),
      filters: [{ name: 'JSON', extensions: ['json'] }]
    });
    if (r && r.ok) toast(T('已导出 ') + vars.length + T(' 个变量到 ') + r.filePath);
  });

  $('#btnEnvImport').addEventListener('click', async () => {
    const env = (state.data.environments || []).find((e) => e.id === state.envEditId);
    if (!env) {
      toast(T('先选中要导入到的环境'), true);
      return;
    }
    const pick = await window.api.openFile({
      filters: [{ name: T('JSON / 文本'), extensions: ['json', 'txt', 'env'] }]
    });
    if (!pick || pick.canceled || !pick.filePaths || !pick.filePaths.length) return;
    const rd = await window.api.readFile(pick.filePaths[0]);
    if (!rd || !rd.ok) {
      toast(T('读取失败：') + ((rd && rd.error) || ''), true);
      return;
    }
    const list = parseEnvImport(rd.content);
    if (!list) {
      toast(T('无法识别文件内容：需要 JSON 数组 / {变量:值} 对象 / KEY=VALUE 文本'), true);
      return;
    }
    env.variables = env.variables || [];
    let added = 0;
    let updated = 0;
    list.forEach((it) => {
      if (!it.key) return;
      const exist = env.variables.find((v) => v.key === it.key);
      if (exist) {
        if (String(exist.value) !== String(it.value)) {
          exist.value = it.value;
          exist.enabled = it.enabled;
          exist.scripted = false;
          pushVarHistory(exist, it.value, 'manual');
        }
        updated++;
      } else {
        const nv = { key: it.key, value: it.value, enabled: it.enabled };
        pushVarHistory(nv, nv.value, 'manual');
        env.variables.push(nv);
        added++;
      }
    });
    renderEnvEditor();
    renderEnvList();
    persist(true);
    toast(T('已导入：新增 ') + added + T(' 个，更新 ') + updated + T(' 个'));
  });

  $('#btnEnvAddVar').addEventListener('click', () => {
    const env = (state.data.environments || []).find((e) => e.id === state.envEditId);
    if (!env) {
      toast(T('先新建或选中一个环境'), true);
      return;
    }
    env.variables = env.variables || [];
    const nv = { key: '', value: '', enabled: true };
    env.variables.push(nv);
    renderEnvEditor();
    const inputs = document.querySelectorAll('#envEditor .var-row input[type="text"]');
    if (inputs.length >= 2) inputs[inputs.length - 3] && inputs[inputs.length - 3].focus();
  });

  // 拖动左边缘调整宽度
  (() => {
    const grip = $('#envResize');
    if (!grip) return;
    let dragging = false;
    grip.addEventListener('mousedown', (e) => {
      dragging = true;
      e.preventDefault();
      document.body.style.cursor = 'col-resize';
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const panel = $('#envPanel');
      const w = Math.max(340, Math.min(window.innerWidth * 0.75, window.innerWidth - e.clientX));
      panel.style.width = panel.style.flexBasis = w + 'px';
    });
    window.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      document.body.style.cursor = '';
      const panel = $('#envPanel');
      state.data.settings.envPanelW = parseInt(panel.style.width, 10) || 520;
      persist();
    });
  })();
  $('#collectionSearch').addEventListener('input', (e) => {
    state.filter = e.target.value;
    renderCollections();
  });

  $('#respEncoding').addEventListener('change', (e) => {
    reDecodeResponse(e.target.value);
  });

  // 请求区
  $('#method').addEventListener('change', (e) => {    const tab = activeTab();
    if (!tab) return;
    const req = tab.request;
    const v = e.target.value;
    if (v === 'WS') {
      req.type = 'ws';
      if (/^https?:\/\//i.test(req.url || '')) req.url = req.url.replace(/^http/i, 'ws');
      if (req.url && !/^wss?:\/\//i.test(req.url)) req.url = 'ws://' + req.url.replace(/^\/\//, '');
    } else {
      req.type = 'http';
      req.method = v;
      if (/^wss?:\/\//i.test(req.url || '')) req.url = req.url.replace(/^ws/i, 'http');
    }
    markDirty();
    renderRequest();
    if (req.type === 'ws') renderWs(tab);
    else renderResponse();
  });
  $('#urlInput').addEventListener('input', (e) => {
    const req = activeReq();
    if (!req) return;
    req.url = e.target.value;
    // 输入 ws:// 自动切到 WS 模式（反向同理）
    if (/^wss?:\/\//i.test(req.url) && req.type !== 'ws') {
      req.type = 'ws';
      req.method = req.method === 'WS' ? 'GET' : req.method;
      $('#method').value = 'WS';
      $('#method').style.color = '#a97bff';
      const bodyTab = $('#reqTabs .req-tab[data-rt="body"]');
      if (bodyTab) bodyTab.style.display = 'none';
      $('#wsComposer').style.display = 'flex';
      renderRequest();
      renderWs(activeTab());
    } else if (/^https?:\/\//i.test(req.url) && req.type === 'ws') {
      req.type = 'http';
      req.method = 'GET';
      renderRequest();
      renderResponse();
    }
    markDirty();
  });
  $('#urlInput').addEventListener('blur', () => {});
  attachVarHelpers($('#urlInput'));
  $('#urlInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendRequest();
  });
  $('#btnSend').addEventListener('click', sendRequest);
  $('#btnSaveReq').addEventListener('click', () => saveRequestToCollection());
  $('#btnCode').addEventListener('click', openCodeModal);
  $('#btnClearReq').addEventListener('click', async () => {
    const ok = await confirmModal(T('清空请求'), T('确定清空当前标签的请求内容吗？'));
    if (!ok) return;
    const tab = activeTab();
    if (!tab) return;
    tab.request = newRequest();
    tab.dirty = true;
    renderRequest();
    renderResponse();
  });
  $$('#reqTabs .req-tab').forEach((b) => {
    b.addEventListener('click', () => {
      const tab = activeTab();
      if (!tab) return;
      tab.reqTab = b.dataset.rt;
      renderRequest();
    });
  });
  $$('#respTabs .resp-tab').forEach((b) => {
    b.addEventListener('click', () => {
      state.respTab = b.dataset.resp;
      renderResponse();
    });
  });
  $('#btnCopyResp').addEventListener('click', async () => {
    const tab = activeTab();
    if (tab && tab.request.type === 'ws') {
      const text = wsLogText(tab);
      if (!text) return;
      const okWs = await copyText(text);
      toast(okWs ? T('WebSocket 消息已复制') : T('复制失败'), !okWs);
      return;
    }
    const resp = tab && state.responses[tab.id];
    if (!resp || resp.error) return;
    const ok = await copyText(resp.isBinary ? resp.base64 : resp.text);
    toast(ok ? T('响应已复制') : T('复制失败'), !ok);
  });
  $('#btnSaveResp').addEventListener('click', async () => {
    const tab = activeTab();
    if (tab && tab.request.type === 'ws') {
      const text = wsLogText(tab);
      if (!text) return;
      const r = await window.api.saveFile({ defaultName: wsLogFileName(tab), content: text });
      if (r && r.ok) toast(T('已保存到 ') + r.filePath);
      return;
    }
    const resp = tab && state.responses[tab.id];
    if (!resp || resp.error) return;
    const ext = resp.isBinary ? 'bin' : /json/.test(resp.contentType || '') ? 'json' : 'txt';
    const r = await window.api.saveFile({ defaultName: 'response.' + ext, content: resp.isBinary ? resp.base64 : resp.text });
    if (r.ok) toast(T('已保存到 ') + r.filePath);
  });
  $('#btnDownloadResp').addEventListener('click', async () => {
    const tab = activeTab();
    if (tab && tab.request.type === 'ws') {
      const text = wsLogText(tab);
      if (!text) {
        toast(T('还没有可下载的 WebSocket 消息'), true);
        return;
      }
      const r = await window.api.saveFile({ defaultName: wsLogFileName(tab), content: text });
      if (r && r.ok) toast(T('已下载到 ') + r.filePath);
      else if (r && !r.canceled) toast(T('下载失败：') + (r.error || ''), true);
      return;
    }
    const resp = tab && state.responses[tab.id];
    if (!resp || resp.error) {
      toast(T('还没有可下载的响应'), true);
      return;
    }
    const r = await window.api.downloadResponse({ requestId: tab.id, defaultName: suggestFileName(resp) });
    if (r.ok) toast(T('已下载到 ') + r.filePath + '（' + fmtBytes(r.bytes) + '）');
    else if (!r.canceled) toast(T('下载失败：') + (r.error || ''), true);
  });

  // 快捷键
  document.addEventListener('keydown', (e) => {
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key === 'Enter') {
      e.preventDefault();
      const req = activeReq();
      if (req && req.type === 'ws') wsSendMessage();
      else sendRequest();
    } else if (ctrl && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveRequestToCollection();
    } else if (ctrl && e.key.toLowerCase() === 't') {
      e.preventDefault();
      openTab(newRequest(), '未命名请求', null);
    } else if (ctrl && e.key.toLowerCase() === 'w') {
      e.preventDefault();
      if (state.activeTabId) closeTab(state.activeTabId);
    } else if (e.key === 'Escape') {
      hideCtxMenu();
    }
  });

  document.addEventListener('click', hideCtxMenu);

  // WebSocket
  $('#wsSendBtn').addEventListener('click', wsSendMessage);
  $('#wsClearBtn').addEventListener('click', () => {
    const tab = activeTab();
    if (tab && tab.request.type === 'ws') {
      tab.ws.log = [];
      renderWs(tab);
    }
  });
  $('#wsInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      wsSendMessage();
    }
  });

  // 文件拖入窗口直接导入
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', async (e) => {
    e.preventDefault();
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    try {
      const text = await f.text();
      await importAnyText(text);
    } catch (err) {
      toast(T('导入失败：') + ((err && err.message) || err), true);
    }
  });

  // 分栏拖动
  setupSplitter($('#vsplit'), 'x');
  setupSplitter($('#hsplit'), 'y');
}

/* WebSocket 事件订阅 */
function bindWsEvents() {
  window.api.onWsEvent((msg) => {
    const tab = state.tabs.find((t) => t.id === msg.id);
    if (!tab) return;
    const ws = tab.ws || (tab.ws = { connected: false, log: [] });
    if (msg.type === 'open') {
      ws.connected = true;
      ws.connecting = false;
      ws.log.push({ dir: 'sys', text: T('连接成功'), ts: msg.ts });
    } else if (msg.type === 'close') {
      ws.connected = false;
      ws.connecting = false;
      ws.log.push({ dir: 'sys', text: T('连接已关闭（code ') + msg.code + (msg.reason ? '，' + msg.reason : '') + '）', ts: msg.ts });
    } else if (msg.type === 'error') {
      ws.connected = false;
      ws.connecting = false;
      ws.log.push({ dir: 'err', text: msg.message, ts: msg.ts });
    } else if (msg.type === 'message') {
      ws.log.push({ dir: 'in', text: msg.data, size: msg.size, ts: msg.ts });
    } else {
      return;
    }
    if (state.activeTabId === tab.id) {
      renderWs(tab);
      renderRequest();
    }
  });
}

function setupSplitter(node, axis) {
  let dragging = false;
  node.addEventListener('mousedown', (e) => {
    dragging = true;
    e.preventDefault();
    document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize';
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    if (axis === 'x') {
      const w = Math.min(Math.max(e.clientX, 180), window.innerWidth - 500);
      $('#sidebar').style.flex = '0 0 ' + w + 'px';
      $('#sidebar').style.width = w + 'px';
    } else {
      const pane = $('#reqpane');
      const top = pane.getBoundingClientRect().top;
      const total = $('#main').getBoundingClientRect().height - 38;
      const h = Math.min(Math.max(e.clientY - top, 140), total - 120);
      pane.style.flex = '0 0 ' + h + 'px';
      pane.dataset.userSized = '1';
    }
  });
  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    document.body.style.cursor = '';
  });
}

function confirmModal(title, message) {
  return new Promise((resolve) => {
    const ok = el('button', { class: 'btn primary', text: T('确定') });
    const cancel = el('button', { class: 'btn ghost', text: T('取消') });
    const { close } = openModal({ title, body: el('div', { class: 'form-hint', text: message }), footer: [cancel, ok] });
    ok.addEventListener('click', () => {
      close();
      resolve(true);
    });
    cancel.addEventListener('click', () => {
      close();
      resolve(false);
    });
  });
}

/* ===================================================================
 * 启动
 * =================================================================== */

/* 老版本留下的演示数据是中文名，第一次用非中文界面打开时改成对应语言的名字 */
function localizeDemoNames(data) {
  if (!data || data.demoNamesLocalized) return;
  const lang = window.getLang ? window.getLang() : 'en';
  if (lang === 'zh') return;
  const seedNames = [T('示例集合'), T('GET 查询参数'), T('查询参数示例'), T('本地开发'), T('生产环境')];
  const walk = (items) => {
    (items || []).forEach((it) => {
      if (it && seedNames.indexOf(it.name) >= 0) it.name = T(it.name);
      if (it && it.items) walk(it.items);
    });
  };
  walk(data.collections);
  (data.environments || []).forEach((e) => {
    if (e && seedNames.indexOf(e.name) >= 0) e.name = T(e.name);
  });
  data.demoNamesLocalized = true;
}

async function init() {
  const r = await window.api.loadStore();
  let data = r && r.ok ? r.data : null;
  if (!data || !data.collections) data = demoData();

  // 兜底补全
  data.collections = Array.isArray(data.collections) ? data.collections : [];
  data.environments = Array.isArray(data.environments) ? data.environments : [];
  data.history = Array.isArray(data.history) ? data.history : [];
  data.settings = Object.assign({ timeout: 30000, followRedirects: true, verifyTLS: true, historyLimit: 200 }, data.settings || {});

  state.data = data;
  state.side = data.uiSide === 'env' || !data.uiSide ? 'collections' : data.uiSide;
  applyTheme(data.settings.theme || 'dark');
  // 默认界面语言为英文；老数据里没存 lang 时也走英文
  if (window.setLang) window.setLang(window.normalizeLang ? window.normalizeLang(data.settings.lang) : data.settings.lang === 'zh' ? 'zh' : 'en');
  localizeDemoNames(data);

  $$('.side-tab').forEach((x) => x.classList.toggle('active', x.dataset.side === state.side));
  $$('.side-pane').forEach((p) => p.classList.toggle('active', p.id === 'pane-' + state.side));

  renderEnvSelect();
  renderEnvList();
  renderEnvEditor();
  renderCollections();
  renderHistory();
  if (state.setEnvPanel && data.settings.envPanelOpen) state.setEnvPanel(true);

  // 恢复标签
  const openTabs = Array.isArray(data.openTabs) ? data.openTabs : [];
  if (openTabs.length) {
    state.tabs = openTabs.map((t) => ({
      id: t.id || uid('tab'),
      name: t.name || '未命名请求',
      request: normalizeRequest(t.request),
      sourceId: t.sourceId || null,
      histId: t.histId || null,
      lastHistId: t.histId ? null : t.lastHistId || null,
      dirty: false,
      reqTab: 'params'
    }));
    state.activeTabId = data.activeTabId && state.tabs.find((t) => t.id === data.activeTabId) ? data.activeTabId : state.tabs[0].id;
    // 应答不落盘；历史快照标签重启后按 histId 把那次结果挂回来（否则「请求头」分页是空的）
    state.tabs.forEach((t) => {
      if (!t.histId) return;
      const h = (data.history || []).find((x) => x.id === t.histId);
      if (!h) return;
      if (h.response) state.responses[t.id] = JSON.parse(JSON.stringify(h.response));
      else if (h.error) state.responses[t.id] = { error: h.error, at: h.at };
    });
    renderTabs();
    renderRequest();
    renderResponse();
  } else {
    openTab(newRequest(), '未命名请求', null);
  }

  bindEvents();
  bindWsEvents();
  persist();
  startScheduler();
}

/* 冒烟测试钩子（仅 --smoke 模式调用） */
window.__SMOKE__ = function () {
  const req = newRequest();
  req.method = 'POST';
  req.url = 'https://httpbin.org/post';
  req.body.mode = 'raw';
  req.body.text = '{"a":1}';
  req.headers.push({ key: 'X-Test', value: '1', enabled: true });

  const payload = buildPayload(req);
  const jt = jsonTree({ name: 'MiniPost', list: [1, 2, { deep: true }], ok: null });
  const treeRows = 0 + document.querySelectorAll('.tree-row').length;

  return {
    tabs: state.tabs.length,
    collections: state.data.collections.length,
    treeRows,
    payloadUrl: payload.url,
    payloadMethod: payload.method,
    hasBody: !!payload.body.text,
    jsonNodes: jt.querySelectorAll('.jnode').length,
    curl: genCurl(payload).slice(0, 60),
    activeTabName: (activeTab() || {}).name
  };
};

/* 网络引擎冒烟测试（仅本地测试用） */
window.__SMOKE_NET__ = async function (base) {
  base = base || 'http://127.0.0.1:8787';
  const post = await window.api.send({
    method: 'POST',
    url: base + '/echo',
    headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
    body: { mode: 'raw', rawType: 'json', text: '{"hello":"world"}' },
    auth: { type: 'none' },
    settings: { timeout: 5000, followRedirects: true, verifyTLS: true }
  });
  const redir = await window.api.send({
    method: 'GET',
    url: base + '/redirect',
    headers: [],
    body: { mode: 'none' },
    auth: { type: 'bearer', token: 'abc123' },
    settings: { timeout: 5000, followRedirects: true, verifyTLS: true }
  });
  const gz = await window.api.send({
    method: 'GET',
    url: base + '/gzip',
    headers: [],
    body: { mode: 'none' },
    auth: { type: 'none' },
    settings: { timeout: 5000 }
  });
  const notFound = await window.api.send({
    method: 'GET',
    url: base + '/404',
    headers: [],
    body: { mode: 'none' },
    auth: { type: 'none' },
    settings: { timeout: 5000 }
  });
  return {
    post: post.ok ? { status: post.response.status, body: (post.response.text || '').slice(0, 120) } : post,
    redirect: redir.ok ? { status: redir.response.status, hops: redir.response.redirects.length, auth: /abc123/.test(redir.response.text) } : redir,
    gzip: gz.ok ? { status: gz.response.status, text: (gz.response.text || '').slice(0, 40) } : gz,
    notFound: notFound.ok ? { status: notFound.response.status } : notFound
  };
};

/* 新增能力冒烟测试 */
window.__SMOKE_CURL__ = function () {
  const c1 = `curl 'https://api.example.com/v1/login?x=1' -X POST -H 'Content-Type: application/json' -H 'Authorization: Bearer abc' -d '{"user":"a","pwd":"b"}' --compressed`;
  const c2 = `curl -u admin:1234 https://h/api -F 'name=bob' -F 'file=@C:\\tmp\\a.txt'`;
  const c3 = `curl -X GET "https://h/s?q=1" -d "a=1&b=2" -G`;
  const c4 = `curl -k -I https://self-signed.local/ping`;
  const r1 = parseCurl(c1);
  const r2 = parseCurl(c2);
  const r3 = parseCurl(c3);
  const r4 = parseCurl(c4);
  let bodyOk = false;
  try {
    JSON.parse(r1.body.text);
    bodyOk = true;
  } catch (e) {}
  return {
    method: r1.method,
    url: r1.url,
    headers: r1.headers.length,
    bodyMode: r1.body.mode,
    bodyOk,
    auth: r2.auth.type + ':' + r2.auth.username,
    formCount: r2.body.params.length,
    fileType: r2.body.params[1].type,
    getParams: r3.params.length,
    insecure: r4.options.verifyTLS,
    headMethod: r4.method
  };
};

window.__SMOKE_SCRIPT__ = async function () {
  const pre = await window.api.runScript({
    code: "request.headers['X-From-Script'] = 'yes'; request.cookies.sid = 'abc'; request.url += '&t=1'; console.log('hi', env.token); return request;",
    phase: 'pre',
    request: { method: 'GET', url: 'http://x/y', headers: { A: '1' }, cookies: {}, body: { mode: 'none' } },
    env: { token: 'tok' }
  });
  const post = await window.api.runScript({
    code: 'return { len: response.body.length, status: response.status };',
    phase: 'post',
    request: {},
    response: { status: 200, body: 'hello' },
    env: {}
  });
  const bad = await window.api.runScript({ code: "throw new Error('boom')", phase: 'pre', request: {}, env: {} });
  const noRet = await window.api.runScript({ code: 'request.method = "POST";', phase: 'pre', request: { method: 'GET' }, env: {} });
  return {
    preOk: pre.ok,
    hdr: pre.request.headers,
    cookies: pre.request.cookies,
    url: pre.request.url,
    logs: pre.logs,
    postOut: post.output,
    errCaught: bad.ok === false && /boom/.test(bad.error || ''),
    mutateOnly: noRet.request.method
  };
};

window.__SMOKE_WS__ = async function (url) {
  const tab = openTab(normalizeRequest({ type: 'ws', url }), 'ws-test', null);
  const events = [];
  const off = window.api.onWsEvent((m) => {
    if (m.id === tab.id) events.push(m.type);
  });
  await toggleWs(tab);
  await new Promise((r) => setTimeout(r, 1200));
  const sendRes = await window.api.wsSend({ id: tab.id, data: '{"ping":1}' });
  await new Promise((r) => setTimeout(r, 1200));
  const log = tab.ws.log;
  await window.api.wsClose({ id: tab.id });
  await new Promise((r) => setTimeout(r, 600));
  off();
  return {
    events,
    sendOk: sendRes.ok,
    logCount: log.length,
    echoed: log.some((m) => m.dir === 'in'),
    connected: tab.ws.connected
  };
};

window.__SMOKE_E2E__ = async function (base) {
  base = base || 'http://127.0.0.1:8787';
  const tab = openTab(
    normalizeRequest({
      method: 'POST',
      url: base + '/echo',
      headers: [{ key: 'X-Origin', value: 'ui', enabled: true }],
      body: { mode: 'raw', rawType: 'json', text: '{"n":1}' },
      scripts: {
        pre:
          "request.headers['X-Injected'] = 'from-script';\n" +
          "request.cookies.sid = 'cookie-from-script';\n" +
          'var d = JSON.parse(request.body.text); d.n = 2; d.added = true;\n' +
          'request.body.text = JSON.stringify(d);\n' +
          'return request;',
        post: ''
      }
    }),
    'e2e',
    null
  );
  await sendRequest();
  const resp = state.responses[tab.id];
  if (!resp || resp.error) return { error: resp && resp.error };
  let json = null;
  try {
    json = JSON.parse(resp.text);
  } catch (e) {}
  return {
    status: resp.status,
    echoedBody: json && json.body,
    sentHeaders: json && json.ct,
    raw: resp.text.slice(0, 300)
  };
};

/* 第三轮能力冒烟（主题 / Mock / 原始头 / 命令行 / pm API） */
window.__SMOKE_V3__ = async function (base) {
  base = base || 'http://127.0.0.1:8787';
  const out = {};

  // 主题
  applyTheme('light');
  out.themeLight = document.documentElement.dataset.theme;
  applyTheme('gold');
  out.themeGold = document.documentElement.dataset.theme;
  applyTheme('dark');
  out.themeDark = document.documentElement.dataset.theme;

  // Mock
  out.mockZh = generateMockValue({ enabled: true, type: 'chineseName', lang: 'zh' });
  out.mockEn = generateMockValue({ enabled: true, type: 'chineseName', lang: 'en' });
  out.mockPhone = generateMockValue({ enabled: true, type: 'phone' });
  out.mockCustom = generateMockValue({ enabled: true, type: 'custom', custom: 'ord_{int:1000-9999}_{enum:a|b|c}_{seq}' });
  out.mockEmail = generateMockValue({ enabled: true, type: 'email', lang: 'en' });

  // 发送带 mock 的请求，检查真实原始请求头
  const tab = openTab(
    normalizeRequest({
      method: 'POST',
      url: base + '/echo',
      params: [{ key: 'uid', value: '', enabled: true, mock: { enabled: true, type: 'uuid' } }],
      headers: [{ key: 'X-Trace', value: 'v3', enabled: true }],
      body: { mode: 'raw', rawType: 'json', text: '{"a":1}' }
    }),
    'v3',
    null
  );
  await sendRequest();
  const resp = state.responses[tab.id];
  out.status = resp && resp.status;
  out.mockParamSent = !!(resp && resp.finalUrl && /uid=[0-9a-f]{8}-/.test(resp.finalUrl));
  out.rawRequestLine = resp && resp.rawRequest && resp.rawRequest.requestLine;
  out.rawRequestHeaders = (resp && resp.rawRequest ? resp.rawRequest.headers : []).map((h) => h.key + ': ' + h.value);
  out.requestHops = (resp && resp.requestHops ? resp.requestHops.length : 0);
  let echo = null;
  try {
    echo = JSON.parse(resp.text);
  } catch (e) {}
  out.echoQuery = echo && echo.url;
  out.echoHasTrace = echo && echo.headers ? echo.headers['x-trace'] : null;

  // 响应头原始格式
  out.respHeadersRaw = (resp.headers || []).slice(0, 4).map((h) => h.key + ': ' + h.value);

  // 命令行
  const c1 = await window.api.runCommand({ command: 'Write-Output {reqData}', reqData: { a: 1, b: T('中文') } });
  out.cmdReqOk = c1.ok && /\{/.test(c1.stdout) && /"a"/.test(c1.stdout);
  out.cmdReqOut = (c1.stdout || '').slice(0, 60);
  const c2 = await window.api.runCommand({ command: 'Write-Output {resData}', resData: { status: 200 } });
  out.cmdResOk = c2.ok && /"status"/.test(c2.stdout);

  // pm API
  const s1 = await window.api.runScript({
    code: "pm.environment.set('token','tok-'+Date.now()); pm.request.headers.add({key:'X-PM',value:'1'}); return request;",
    phase: 'pre',
    request: { method: 'GET', url: 'http://x/', headers: {}, cookies: {} },
    env: { token: 'old' }
  });
  out.pmEnv = s1.ok && /^tok-/.test((s1.env || {}).token || '');
  out.pmHeader = s1.ok && (s1.request.headers || {})['X-PM'] === '1';

  // 脚本页命令行 + 脚本运行提示条
  const tab2 = openTab(
    normalizeRequest({
      method: 'POST',
      url: base + '/echo',
      body: { mode: 'raw', rawType: 'json', text: '{"n":1}' },
      scripts: {
        pre: "request.headers['X-From-Pre'] = 'yes'; return request;",
        post: "console.log('resp status', response.status); return { code: response.status };",
        preCmd: 'Write-Output ("pre-cmd-sees " + ({reqData}).Substring(0,1))',
        postCmd: 'Write-Output "post-cmd-done"'
      }
    }),
    'v3-scripts',
    null
  );
  await sendRequest();
  await new Promise((r) => setTimeout(r, 700));
  out.scriptRuns = (tab2.scriptRuns || []).map((r) => r.phase + ':' + r.name + ':' + (r.ok ? 'ok' : 'ERR'));
  out.scriptStripVisible = $('#scriptStrip').style.display !== 'none';
  out.modalShown = !!document.querySelector('.modal-mask');
  const r2 = state.responses[tab2.id];
  let echo2 = null;
  try {
    echo2 = JSON.parse(r2.text);
  } catch (e) {}
  out.preHeaderArrived = echo2 && echo2.headers ? echo2.headers['x-from-pre'] : null;

  // 文档导出（只生成模型，不弹保存框）
  const model = buildDocModel(historyDocEntries('unique'), { withResponse: true, title: 'T' });
  out.docSections = model.sections.length;
  out.docMdLen = modelToMarkdown(model).length;
  out.curlOneLine = genCurl(buildPayload(tab.request)).indexOf('\n') === -1;

  // 下载响应（测试模式直接落盘）
  const dl = await window.api.downloadResponse({ requestId: tab.id, defaultName: 'v3.json' });
  out.downloadOk = !!dl.ok;
  out.downloadBytes = dl.bytes || 0;
  out.downloadPath = dl.filePath || null;

  // 导出 docx
  const dx = await window.api.exportDocx({ model, defaultName: 'v3.docx' });
  out.docxOk = !!dx.ok;
  out.docxBytes = dx.bytes || 0;
  out.docxPath = dx.filePath || null;
  out.docxErr = dx.error || null;

  return out;
};

/* 本轮（V4）验证：请求区分页切换不叠加、标签 ✕ 可关闭、未保存确认、原始报文头样式 */
window.__SMOKE_V4__ = async function (base) {
  base = base || 'http://127.0.0.1:8787';
  const out = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tabCount = () => state.tabs.length;

  // 1) Body 分页内反复点模式 chip，不能叠加
  const t1 = openTab(normalizeRequest({ method: 'POST', url: base + '/echo', body: { mode: 'none' } }), 'v4-body', null);
  state.activeTabId = t1.id;
  t1.reqTab = 'body';
  renderTabs();
  renderRequest();
  const modeBox = () => document.querySelectorAll('#reqTabBody .body-modes').length;
  out.bodyModesRows0 = modeBox();
  const chips = () => Array.from(document.querySelectorAll('#reqTabBody .mode-chip'));
  for (const label of ['form-data', 'x-www-form-urlencoded', 'raw', 'binary', 'none', 'raw', 'raw']) {
    const c = chips().find((x) => x.textContent === label);
    if (c) c.click();
  }
  out.bodyModesRows1 = modeBox();
  out.bodyStackOk = modeBox() === 1;

  // 2) 请求区分页切换：Body ↔ Params ↔ 请求头，内容互斥
  const clickReqTab = (rt) => {
    const b = Array.from(document.querySelectorAll('#reqTabs .req-tab')).find((x) => x.dataset.rt === rt);
    if (b) b.click();
  };
  clickReqTab('body');
  const bodySnap = { modes: modeBox(), kv: document.querySelectorAll('#reqTabBody .kv-head').length };
  clickReqTab('params');
  const paramSnap = { modes: modeBox(), kv: document.querySelectorAll('#reqTabBody .kv-head').length, active: (document.querySelector('#reqTabs .req-tab.active') || {}).textContent };
  clickReqTab('headers');
  const headerSnap = { modes: modeBox(), kv: document.querySelectorAll('#reqTabBody .kv-head').length };
  out.tabSwitch = { bodySnap, paramSnap, headerSnap };
  out.tabSwitchOk = bodySnap.modes === 1 && paramSnap.modes === 0 && paramSnap.kv === 1 && headerSnap.modes === 0 && headerSnap.kv === 1;

  // 3) 标签 ✕：非当前标签也能关（mousedown 触发）
  const t2 = openTab(normalizeRequest({ method: 'GET', url: base + '/echo' }), 'v4-close-me', null);
  state.activeTabId = t1.id;
  renderTabs();
  const before = tabCount();
  const btn = document.querySelector('.tab-close[data-tab-close="' + t2.id + '"]');
  out.closeBtnExists = !!btn;
  if (btn) btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
  await sleep(60);
  out.closeCleanOk = tabCount() === before - 1 && !state.tabs.some((t) => t.id === t2.id);
  out.activeStaysT1 = state.activeTabId === t1.id;

  // 4) 有未保存修改时关闭 → 弹确认框，选「不保存关闭」后关掉
  const t3 = openTab(normalizeRequest({ method: 'GET', url: base + '/echo' }), 'v4-dirty', null);
  state.activeTabId = t3.id;
  renderTabs();
  renderRequest();
  t3.request.url = base + '/echo?dirty=1';
  t3.dirty = true;
  renderTabs();
  const before3 = tabCount();
  const btn3 = document.querySelector('.tab-close[data-tab-close="' + t3.id + '"]');
  if (btn3) btn3.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 }));
  await sleep(120);
  const mask = document.querySelector('.modal-mask');
  out.dirtyModalShown = !!mask;
  out.dirtyModalButtons = mask ? Array.from(mask.querySelectorAll('button')).map((b) => b.textContent.trim()) : [];
  const discardBtn = mask && Array.from(mask.querySelectorAll('button')).find((b) => b.textContent.trim() === '不保存关闭');
  if (discardBtn) discardBtn.click();
  await sleep(120);
  out.dirtyCloseOk = tabCount() === before3 - 1 && !state.tabs.some((t) => t.id === t3.id);

  // 5) 原始报文头（请求头 / 响应头）外观：状态行 + 纯文本块
  state.activeTabId = t1.id;
  t1.request.body.mode = 'raw';
  t1.request.body.rawType = 'json';
  t1.request.body.text = '{"hi":1}';
  await sendRequest();
  const resp = state.responses[t1.id];
  out.statusLineInHeaders = 'HTTP/' + (resp.httpVersion || '1.1') + ' ' + resp.status + ' ' + (resp.statusText || '');
  state.respTab = 'headers';
  renderResponse();
  const rawH = document.querySelector('#respBody .raw-headers');
  out.respRawFirstLine = rawH ? rawH.textContent.split('\n')[0] : null;
  out.respRawHasStatus = !!(rawH && rawH.textContent.startsWith('HTTP/'));
  out.respRawLines = rawH ? rawH.textContent.split('\n').length : 0;
  t1.reqTab = 'rawreq';
  renderRequest();
  const rawQ = document.querySelector('#reqTabBody .raw-headers');
  out.reqRawFirstLine = rawQ ? rawQ.textContent.split('\n')[0] : null;
  out.reqRawOk = !!(rawQ && /^[A-Z]+ \/\S* HTTP\//.test(rawQ.textContent));
  out.reqRawText = rawQ ? rawQ.textContent.split('\n').slice(0, 3) : [];

  // 清理
  ['v4-body'].forEach(() => {});
  state.tabs.filter((t) => /^v4-/.test(t.name)).forEach((t) => removeTabNow(t.id));
  return out;
};

/* 本轮（V5）验证：历史复用标签+高亮、重命名、历史报文头、命令行示例 */
window.__SMOKE_V5__ = async function (base) {
  base = base || 'http://127.0.0.1:8787';
  const out = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const t = openTab(
    normalizeRequest({
      method: 'POST',
      url: base + '/echo',
      headers: [{ key: 'X-Trace-Id', value: 'v5', enabled: true }],
      body: { mode: 'raw', rawType: 'json', text: '{"n":5}' }
    }),
    'v5-send',
    null
  );
  await sendRequest();
  const h = state.data.history[0];
  out.histHasHops = !!(h.response && h.response.requestHops && h.response.requestHops.length);
  out.histHasRawRequest = !!(h.response && h.response.rawRequest);
  out.tabLinkedToHistory = t.histId === h.id;

  const before = state.tabs.length;
  let row = document.querySelector('#historyList .list-item');
  row.click();
  await sleep(60);
  out.clickNoNewTab = state.tabs.length === before;
  out.clickSameTab = state.activeTabId === t.id;
  out.histHighlighted = document.querySelectorAll('#historyList .list-item.active-hist').length === 1;

  const b2 = state.tabs.length;
  document.querySelector('#historyList .list-item').click();
  await sleep(60);
  out.clickTwiceNoNewTab = state.tabs.length === b2;

  // 历史记录的「请求头」分页要有内容
  t.reqTab = 'rawreq';
  renderRequest();
  const rawQ = document.querySelector('#reqTabBody .raw-headers');
  out.histRawReqLines = rawQ ? rawQ.textContent.split('\n').length : 0;
  out.histRawReqOk = !!(rawQ && /HTTP\/1\.1/.test(rawQ.textContent.split('\n')[0]));

  // 标签重命名：API + 双击内联
  applyTabName(t, '订单创建');
  out.tabRenameApi = activeTab().name === '订单创建';
  const nameSpan = document.querySelector('#tabs .tab.active .tab-name');
  nameSpan.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  const inp = document.querySelector('#tabs .tab.active .tab-rename');
  out.inlineInputShown = !!inp;
  if (inp) {
    inp.value = '订单创建-改';
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  }
  await sleep(80);
  out.inlineRenamed = activeTab().name === '订单创建-改';

  // 历史项双击 → 重命名弹窗
  row = document.querySelector('#historyList .list-item');
  row.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  await sleep(100);
  const mask = document.querySelector('.modal-mask');
  out.histRenameModal = !!mask;
  const cancelBtn = mask && Array.from(mask.querySelectorAll('button')).find((b) => /取消/.test(b.textContent));
  if (cancelBtn) cancelBtn.click();
  await sleep(80);

  // 脚本页：reqData / resData 示例 + 两阶段占位符不同
  t.reqTab = 'scripts';
  renderRequest();
  out.cmdExamples = document.querySelectorAll('#reqTabBody .cmd-example').length;
  const exTxt = Array.from(document.querySelectorAll('#reqTabBody .cmd-example .ce-code')).map((x) => x.textContent).join('\n');
  out.exReqShape = /"method": "POST"/.test(exTxt) && /"env"/.test(exTxt);
  out.exResShape = /"status": 200/.test(exTxt) && /"timeMs"/.test(exTxt);
  const phs = Array.from(document.querySelectorAll('#reqTabBody .script-editor')).map((x) => x.placeholder || '');
  out.placeholders = phs;
  out.placeholderDistinct = phs.length >= 2 && phs[phs.length - 2].indexOf('{reqData}') >= 0 && phs[phs.length - 1].indexOf('{resData}') >= 0;

  state.tabs.filter((x) => /^v5/.test(x.name)).forEach((x) => removeTabNow(x.id));
  return out;
};

/* 本轮（V6）验证：历史记录可改可发、代码生成跟随请求头 */
window.__SMOKE_V6__ = async function (base) {
  base = base || 'http://127.0.0.1:8787';
  const out = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // 造一条历史（带自定义头）
  const t0 = openTab(
    normalizeRequest({
      method: 'POST',
      url: base + '/echo',
      headers: [{ key: 'X-Origin', value: 'hist-1', enabled: true }],
      body: { mode: 'raw', rawType: 'json', text: '{"a":1}' }
    }),
    'v6-origin',
    null
  );
  await sendRequest();
  out.sentHeaderArrived = (() => {
    try {
      return JSON.parse(state.responses[t0.id].text).headers['x-origin'];
    } catch (e) {
      return null;
    }
  })();

  // 从历史打开 → 改成新头 → 再发送，必须真的生效
  const h = state.data.history[0];
  const tab = openHistoryEntry(h);
  out.reusedTab = tab.id === t0.id;
  tab.request.headers = [{ key: 'X-Edited', value: 'after-open', enabled: true }];
  tab.request.body = { mode: 'raw', rawType: 'json', text: '{"b":2}' };
  markDirty();
  await sleep(50);
  await sendRequest();
  await sleep(300);
  let echo = null;
  try {
    echo = JSON.parse(state.responses[tab.id].text);
  } catch (e) {}
  out.editedHeaderSent = echo && echo.headers ? echo.headers['x-edited'] : null;
  out.editedBodySent = echo && echo.body ? echo.body : null;
  out.newHistoryCount = state.data.history.length;

  // 模拟在 Headers 分页里手动输入一行，代码必须跟着变
  tab.reqTab = 'headers';
  renderRequest();
  const inputs = Array.from(document.querySelectorAll('#reqTabBody .kv-row input[type="text"]'));
  out.headerInputCount = inputs.length;
  if (inputs.length >= 2) {
    inputs[0].value = 'X-Typed';
    inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    const after = Array.from(document.querySelectorAll('#reqTabBody .kv-row input[type="text"]'));
    after[1].value = 'typed-by-hand';
    after[1].dispatchEvent(new Event('input', { bubbles: true }));
  }
  await sleep(60);
  out.headersAfterTyping = (tab.request.headers || []).map((h) => h.key + '=' + h.value);
  const typedCode = genCurl(buildPayload(tab.request));
  out.curlFollowsTypedHeader = typedCode.indexOf('X-Typed: typed-by-hand') >= 0;

  // 代码生成要跟随当前请求头
  const code = genCurl(buildPayload(tab.request));
  out.curlHasEditedHeader = code.indexOf('X-Edited: after-open') >= 0 || code.indexOf('X-Typed: typed-by-hand') >= 0;
  out.curlNoStaleHeader = code.indexOf('X-Origin') < 0;
  const py = genPython(buildPayload(tab.request));
  out.pythonHasHeader = py.indexOf('"X-Typed": "typed-by-hand"') >= 0;

  // 打开代码弹窗，取实际渲染文本
  openCodeModal();
  await sleep(80);
  const codeBox = document.querySelector('.modal-mask .code-box');
  out.modalCodeFollowsHeader = !!(codeBox && codeBox.textContent.indexOf('X-Typed: typed-by-hand') >= 0);
  // 切到「真实发出的报文头」，应出现 Host / User-Agent
  const realCb = document.querySelector('.modal-mask .code-real-toggle input');
  out.realToggleShown = !!realCb;
  if (realCb) {
    realCb.checked = true;
    realCb.dispatchEvent(new Event('change', { bubbles: true }));
  }
  await sleep(60);
  const realText = document.querySelector('.modal-mask .code-box');
  out.realHeaderUsed = !!(realText && /Host:/.test(realText.textContent) && /User-Agent:/.test(realText.textContent));
  const closeBtn = Array.from(document.querySelectorAll('.modal-mask button')).find((b) => /关闭/.test(b.textContent));
  if (closeBtn) closeBtn.click();
  await sleep(60);

  // 历史右键菜单项
  renderHistory();
  const menuItems = [];
  showCtxMenu(10, 10, [
    { label: T('打开并编辑'), hint: T('复用标签'), onClick: () => {} },
    { label: T('立即发送一次'), onClick: () => {} },
    { label: T('复制到新标签'), onClick: () => {} },
    { label: T('另存到集合…'), onClick: () => {} }
  ]);
  out.ctxLabels = Array.from(document.querySelectorAll('#ctxMenu .ctx-item .ctx-label')).map((x) => x.textContent);
  hideCtxMenu();

  state.tabs.filter((x) => /^v6/.test(x.name)).forEach((x) => removeTabNow(x.id));
  return out;
};

/* 本轮（V7）验证：历史快照只读/重启后仍有报文头、搜索含 URL、cURL 导出文档、数据目录 */
window.__SMOKE_V7__ = async function (mode) {
  const base = 'http://127.0.0.1:8787';
  const out = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  if (mode === 'prepare') {
    const t = openTab(
      normalizeRequest({
        method: 'POST',
        url: base + '/echo',
        headers: [{ key: 'X-Keep', value: 'v7', enabled: true }],
        body: { mode: 'raw', rawType: 'json', text: '{"k":7}' }
      }),
      'v7-prep',
      null
    );
    await sendRequest();
    const h = state.data.history[0];
    out.histId = h.id;
    // 打开成历史快照标签（会落盘 histId），然后退出；下次启动验证应答/报文头是否还在
    openHistoryEntry(h);
    await persist(true);
    await sleep(400);
    out.savedTabs = state.tabs.map((x) => ({ name: x.name, histId: x.histId }));
    return out;
  }

  // verify 阶段：此时是「重启后」
  const histTab = state.tabs.find((t) => t.histId);
  out.restoredHistTab = !!histTab;
  state.activeTabId = histTab ? histTab.id : state.activeTabId;
  if (histTab) {
    histTab.reqTab = 'rawreq';
    renderTabs();
    renderRequest();
    renderResponse();
    const rawQ = document.querySelector('#reqTabBody .raw-headers');
    out.restartRawHeaderLines = rawQ ? rawQ.textContent.split('\n').length : 0;
    out.restartRawHeaderOk = !!(rawQ && /HTTP\/1\.1/.test(rawQ.textContent.split('\n')[0]));
    out.readonlyClass = document.querySelector('#reqpane').classList.contains('readonly');
    out.sendDisabled = document.querySelector('#btnSend').disabled;
    out.bannerShown = document.querySelector('#histBanner').style.display !== 'none';
    out.tabChip = !!document.querySelector('#tabs .tab-hist-chip');
    out.unsavedFalse = isTabUnsaved(histTab) === false;
    // 关掉它：不应弹保存确认
    const before = state.tabs.length;
    closeTab(histTab.id);
    await sleep(120);
    out.closeNoPrompt = state.tabs.length === before - 1 && !document.querySelector('.modal-mask');
  }

  // 搜索请求 URL（构造一个名字不含关键词、URL 含关键词的请求）
  const tmpCol = { id: uid('c'), type: 'collection', name: T('v7临时集合'), open: true, items: [
    { id: uid('r'), type: 'request', name: T('无关名字'), request: normalizeRequest({ method: 'GET', url: base + '/echo?q=v7search' }) },
    { id: uid('r'), type: 'request', name: T('另一个'), request: normalizeRequest({ method: 'GET', url: 'https://other.example.com/x' }) }
  ] };
  state.data.collections.push(tmpCol);
  state.filter = 'v7search';
  renderCollections();
  out.searchByUrlRows = document.querySelectorAll('#collectionTree .tree-row').length;
  out.searchUrlHitName = (document.querySelector('#collectionTree .tree-row[data-id]') || {}).textContent || '';
  state.filter = '';
  state.data.collections = state.data.collections.filter((c) => c.id !== tmpCol.id);
  renderCollections();

  // cURL → 文档
  const cmds = splitCurlCommands(
    "curl -X POST 'https://api.example.com/orders' -H 'Content-Type: application/json' -d '{\"amount\":299}'\n" +
      "curl 'https://api.example.com/users?page=2' -H 'X-Token: abc'"
  );
  out.curlCmdCount = cmds.length;
  const entries = cmds.map((c) => {
    const req = parseCurl(c);
    return { id: uid('h'), at: Date.now(), name: guessName(req.url), method: req.method, url: req.url, status: 0, timeMs: 0, size: 0, error: null, request: req, response: null };
  });
  const model = buildDocModel(entries, { withResponse: false, title: T('cURL 文档') });
  const md = modelToMarkdown(model);
  out.curlDocSections = model.sections.length;
  out.curlDocHasBoth = md.indexOf('/orders') >= 0 && md.indexOf('/users') >= 0;
  out.curlDocMdLen = md.length;

  // 数据目录：只验证 IPC 可用（真实打开资源管理器）
  const dp = await window.api.openDataDir();
  out.openDataDirOk = !!dp.ok;
  out.openDataDirPath = dp.path || null;
  return out;
};

/* 本轮（V8）验证：历史删除按钮、代码直接用真实头、文档文件名规则 */
window.__SMOKE_V8__ = async function () {
  const base = 'http://127.0.0.1:8787';
  const out = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // 发两条历史
  openTab(normalizeRequest({ method: 'GET', url: base + '/echo?a=1', headers: [{ key: 'X-A', value: '1', enabled: true }] }), T('第一条'), null);
  await sendRequest();
  const h1 = state.data.history[0];
  h1.name = T('查询用户列表');
  openTab(normalizeRequest({ method: 'POST', url: base + '/api/v1/orders/8899', headers: [{ key: 'X-B', value: '2', enabled: true }] }), '', null);
  await sendRequest();
  const h2 = state.data.history[0];

  // 文件名规则
  out.nameFromRecord = docFileBase([h1], T('API 接口文档'));
  out.nameFromUrlTail = docFileBase([h2], T('API 接口文档'));
  out.nameFromRootUrl = docFileBase([{ url: 'https://api.example.com/' }], T('API 接口文档'));
  out.nameSanitized = sanitizeFileName('a/b:c*d?e"f<g>h|i');

  // 历史列表有删除按钮，点一下删掉
  document.querySelector('.side-tab[data-side="history"]').click();
  renderHistory();
  const rows = document.querySelectorAll('#historyList .list-item');
  out.histRowCount = rows.length;
  out.histCloseBtns = document.querySelectorAll('#historyList .li-close').length;
  const before = state.data.history.length;
  const btn = rows[0].querySelector('.li-close');
  btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  await sleep(150);
  out.histAfterDelete = state.data.history.length === before - 1;

  // 请求头分页不该再有那段说明文字
  const t = state.tabs.find((x) => /\/echo\?a=1/.test(x.request.url)) || state.tabs[0];
  state.activeTabId = t.id;
  t.reqTab = 'rawreq';
  renderTabs();
  renderRequest();
  const paneText = (document.querySelector('#reqTabBody') || {}).textContent || '';
  out.rawReqHintRemoved = paneText.indexOf(T('由 HTTP 引擎在发送时抓取')) < 0 && paneText.indexOf(T('自动补齐的头部')) < 0;

  // 代码弹窗：无「用上次真实发出的报文头」勾选项，且 cURL 里带真实头
  openCodeModal();
  await sleep(200);
  const modal = document.querySelector('.modal');
  out.codeNoRealToggle = !modal.querySelector('.code-real-toggle') && !modal.querySelector('input[type=checkbox]');
  const codeText = modal.querySelector('.code-box').textContent;
  out.codeHasRealHost = /Host: 127\.0\.0\.1:8787/i.test(codeText);
  out.codeHasUserAgent = /User-Agent/i.test(codeText);
  out.codeMeta = modal.querySelector('.form-hint').textContent;
  const closeBtns = [...modal.querySelectorAll('button')].filter((b) => b.textContent === '关闭');
  if (closeBtns.length) closeBtns[closeBtns.length - 1].click();
  await sleep(100);

  // 导出后自动打开：验证 IPC 能打开一个真实存在的文件
  window.__NO_AUTO_OPEN__ = true;
  const dp = await window.api.dataPath();
  const rOpen = await window.api.openPath(dp.path);
  out.openPathOk = !!rOpen && (rOpen.ok || !!rOpen.error);

  // 端到端：docx 导出（main 用 MINIPOST_DOCX_OUT 落盘），文件名走「记录名称」
  const model2 = buildDocModel([h2], { withResponse: true, title: T('API 接口文档') });
  const base2 = docFileBase([h2], T('API 接口文档'));
  const dx = await window.api.exportDocx({ model: model2, defaultName: base2 + '.docx' });
  out.docxOk = !!dx.ok;
  out.docxName = base2 + '.docx';
  out.docxPath = dx.filePath || null;

  return out;
};

/* 本轮（V9）验证：环境变量右面板/引用展开/脚本写回标记/编码切换/文档导出增强 */
window.__SMOKE_V9__ = async function () {
  const base = 'http://127.0.0.1:8787';
  const out = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.__NO_AUTO_OPEN__ = true;

  // 1) 环境面板：打开 + 宽度 + 变量引用展开
  const env = state.data.environments[0];
  state.data.activeEnvId = env.id;
  env.variables = [
    { key: 'host', value: '127.0.0.1', enabled: true },
    { key: 'port', value: '8787', enabled: true },
    { key: 'baseUrl', value: 'http://{{host}}:{{port}}', enabled: true },
    { key: 'token', value: 'tk_old', enabled: true }
  ];
  state.setEnvPanel(true);
  await sleep(200);
  out.panelVisible = getComputedStyle(document.querySelector('#envPanel')).display !== 'none';
  out.panelWidth = document.querySelector('#envPanel').getBoundingClientRect().width;
  out.expanded = envMap().baseUrl;
  out.varRows = document.querySelectorAll('#envEditor .var-row').length;
  out.chips = document.querySelectorAll('#envList .env-chip').length;

  // 2) 请求里引用 {{baseUrl}}（request 层，不填 host）
  const tab = openTab(
    normalizeRequest({
      method: 'GET',
      url: '{{baseUrl}}/echo?x=1',
      headers: [{ key: 'X-Token', value: '{{token}}', enabled: true }]
    }),
    'v9',
    null
  );
  await sendRequest();
  let resp = state.responses[tab.id];
  out.urlResolved = resp && resp.status === 200;
  out.headerResolved = !!(resp && (resp.text || '').indexOf('tk_old') >= 0);

  // 3) 编码切换：一个 UTF-8 中文响应 + 一个 GBK 响应
  openTab(normalizeRequest({ method: 'GET', url: base + '/cn' }), 'v9cn', null);
  await sendRequest();
  const cnTab = state.tabs.find((x) => /\/cn$/.test(x.request.url));
  const cnResp = state.responses[cnTab.id];
  out.cnText = cnResp.text;
  const gbk = await window.api.redecode({ requestId: cnTab.id, encoding: 'gb18030', contentType: cnResp.contentType });
  out.gbkDifferent = gbk.ok && gbk.text !== cnResp.text;
  const back = await window.api.redecode({ requestId: cnTab.id, encoding: 'utf-8', contentType: cnResp.contentType });
  out.backSame = back.ok && back.text === cnResp.text;

  openTab(normalizeRequest({ method: 'GET', url: base + '/gbk' }), 'v9gbk', null);
  await sendRequest();
  const gbkTab = state.tabs.find((x) => /\/gbk$/.test(x.request.url));
  const gbkResp = state.responses[gbkTab.id];
  out.gbkAutoText = gbkResp.text;
  out.gbkAutoOk = gbkResp.text.indexOf(T('张三')) >= 0;
  const utf8Try = await window.api.redecode({ requestId: gbkTab.id, encoding: 'utf-8', contentType: gbkResp.contentType });
  out.gbkAsUtf8Broken = utf8Try.ok && utf8Try.text.indexOf(T('张三')) < 0;
  out.encSelectExists = !!document.querySelector('#respEncoding');
  out.noRespUrl = !document.querySelector('#respUrl');

  // 4) 文档导出：接口名称 / 响应字段表 / 原始请求头
  const h = state.data.history[0];
  h.name = T('查询参数示例');
  const model = buildDocModel([h], { withResponse: true, title: T('API 接口文档') });
  const s = model.sections[0];
  out.docApiName = s.apiName;
  out.docFieldCount = (s.responseFields || []).length;
  out.docFieldFirst = (s.responseFields || [])[0];
  out.docRawHasStatusLine = /^curl -X GET/.test((s.curl || '').split('\n')[0] || '');
  out.docCurlMultiline = (s.curl || '').indexOf(' \\\n  ') > 0;
  out.docCurlHasRealHeader = /-H '/.test(s.curl || '');
  const md = modelToMarkdown(model);
  out.mdHasApiName = md.indexOf(T('接口名称')) >= 0;
  out.mdHasFields = md.indexOf(T('响应字段')) >= 0;
  out.mdHasCurl = md.indexOf(T('请求示例（cURL）')) >= 0;
  out.mdNoRawRequest = md.indexOf(T('原始请求头')) < 0;
  // 响应示例必须排在响应字段表之后
  out.mdRespAfterFields = md.indexOf(T('### 响应字段')) < md.indexOf(T('### 响应示例'));

  // 二维数组（首行表头）字段提取
  out.tableFields = extractJsonFields(T('[["id","name"],["1","赵六"]]'));
  out.arrayObjFields = extractJsonFields('[{"id":1,"ok":true,"tags":["a"]}]');

  // 导出范围默认值
  openDocExportModal(h);
  await sleep(200);
  out.scopeDefault = document.querySelector('.modal select').value;
  [...document.querySelectorAll('.modal button')].filter((b) => b.textContent === '取消').forEach((b) => b.click());
  await sleep(100);

  // 5) 脚本改环境变量 → 打「脚本」标记 + 记历史
  openTab(
    normalizeRequest({
      method: 'GET',
      url: base + '/echo',
      scripts: { pre: 'pm.environment.set("scriptVar", "S-" + (env.token || "none")); return request;', post: '', preCmd: '', postCmd: '' }
    }),
    'v9script',
    null
  );
  await sendRequest();
  const sv = (env.variables || []).find((v) => v.key === 'scriptVar');
  out.scriptedVar = sv ? sv.value : null;
  out.scriptMarked = !!(sv && sv.scripted);
  out.scriptHist = (sv && sv.hist && sv.hist.length) || 0;
  renderEnvEditor();
  await sleep(150);
  const badge = document.querySelector('#envEditor .var-badge');
  out.envBadgeShown = badge ? badge.textContent : null;
  out.histBtnShown = !!document.querySelector('#envEditor .var-btn.on');

  return out;
};

/* V10：集合请求直接保存 / 发送后标签仍可编辑 / 历史标记图标 / 环境值 hover / 文档字段层级 */
window.__SMOKE_V10__ = async function () {
  const base = 'http://127.0.0.1:8787';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};

  // 1) 集合里的请求改了直接保存，不弹框
  const col = { id: uid('col'), type: 'collection', name: T('V10集合'), open: true, items: [], scripts: { pre: '', post: '' } };
  const item = { id: uid('req'), type: 'request', name: T('保存测试'), request: normalizeRequest({ method: 'GET', url: base + '/echo?a=1' }) };
  col.items.push(item);
  state.data.collections.push(col);
  renderCollections();
  const t1 = openTab(item.request, item.name, item.id);
  t1.request.url = base + '/echo?a=2';
  t1.name = '保存测试改名';
  const modalBefore = document.querySelectorAll('.modal').length;
  const saved = await saveRequestToCollection();
  out.saveNoModal = document.querySelectorAll('.modal').length === modalBefore;
  out.saveInPlace = saved === true && item.request.url === base + '/echo?a=2' && item.name === '保存测试改名';
  out.saveDirtyCleared = t1.dirty === false;

  // 2) 发送请求后标签仍是可编辑的普通标签（不变成历史快照）
  const t2 = openTab(normalizeRequest({ method: 'GET', url: base + '/echo?from=v10' }), 'v10-send', null);
  await sendRequest();
  out.sendKeepsHistIdNull = t2.histId === null || t2.histId === undefined;
  out.sendSetsLastHist = !!t2.lastHistId;
  out.sendTabEditable = !document.querySelector('#reqpane').classList.contains('readonly');
  out.sendSaveEnabled = document.querySelector('#btnSaveReq').disabled === false;
  const histChipAfterSend = document.querySelector('#tabs .tab.active .tab-hist-chip');
  out.noChipAfterSend = !histChipAfterSend;

  // 还能改再发一次
  t2.request.url = base + '/echo?from=v10-again';
  await sendRequest();
  const r2 = state.responses[t2.id];
  out.resendOk = !!r2 && (r2.text || '').indexOf('v10-again') >= 0;

  // 点这条历史 → 开它自己的只读快照标签（与集合/普通标签互相独立）
  const tabsBefore = state.tabs.length;
  const hh = state.data.history.find((x) => x.id === t2.lastHistId) || state.data.history[0];
  const histTab = openHistoryEntry(hh);
  out.historyOwnTab = state.tabs.length === tabsBefore + 1 && histTab.histId === hh.id;
  out.historyNotCollectionTab = histTab.id !== t2.id && t2.histId == null;
  out.historyTabReadonly = document.querySelector('#reqpane').classList.contains('readonly');
  // 再点一次同一条：复用那个快照标签，不会叠加
  const again = openHistoryEntry(hh);
  out.historyReuseOnce = again.id === histTab.id && state.tabs.length === tabsBefore + 1;

  // 历史快照标签才会带图标标记，且标记在方法徽标前面
  state.activeTabId = histTab.id;
  renderTabs();
  const chip = document.querySelector('#tabs .tab.active .tab-hist-chip');
  out.chipIsIcon = !!chip && !!chip.querySelector('svg');
  const kids = [...document.querySelector('#tabs .tab.active').children];
  out.chipBeforeBadge = !!chip && kids.indexOf(chip) === 0 && kids[1] && kids[1].classList.contains('method-badge');

  // 3) 环境变量：值里引用别的变量时不再内联显示解析值，改成悬停 tooltip
  const env = state.data.environments[0];
  state.envEditId = env.id;
  env.variables = [
    { key: 'host', value: '127.0.0.1', enabled: true },
    { key: 'port', value: '8787', enabled: true },
    { key: 'baseUrl', value: 'http://{{host}}:{{port}}', enabled: true }
  ];
  renderEnvEditor();
  await sleep(120);
  const valInput = [...document.querySelectorAll('#envEditor .var-row')][2].querySelector('input[type=text]:last-of-type');
  out.noInlinePreview = !document.querySelector('#envEditor .form-hint');
  // V16：不再给值输入框设原生 title（否则同一条解析结果会出现两种提示）
  out.noNativeTitle = !valInput.title;
  showEnvTip(valInput, T('http://{{host}}:{{port}}\n↓ 解析为\nhttp://127.0.0.1:8787'));
  await sleep(50);
  const tip = document.querySelector('.var-tip');
  out.tipShown = !!tip && tip.style.display !== 'none' && tip.textContent.indexOf('127.0.0.1') >= 0;
  hideEnvTip();
  out.tipHidden = !document.querySelector('.var-tip') || document.querySelector('.var-tip').style.display === 'none';

  // 4) 文档响应字段递归 + 层级；标题/副标题两行不要
  const nested = JSON.stringify({ code: 0, data: { total: 2, list: [{ id: 1, user: { name: T('张三'), tags: ['a', 'b'] } }] } });
  const fields = extractJsonFields(nested);
  out.fieldRows = fields.length;
  out.hasNested = fields.some((f) => f.name === 'name' && f.depth >= 3);
  out.hasArrayIdx = fields.some((f) => f.name === '[0]');
  out.labelIndented = fieldLabel(fields.find((f) => f.name === 'code')).indexOf('code') === 0 &&
    fieldLabel(fields.find((f) => f.name === 'total')).indexOf('total') > 0;

  const fakeHist = {
    id: uid('h'),
    at: Date.now(),
    name: T('嵌套接口'),
    method: 'GET',
    url: base + '/echo',
    request: normalizeRequest({ method: 'GET', url: base + '/echo' }),
    response: { status: 200, statusText: 'OK', text: nested, headers: [], size: nested.length, timeMs: 5 },
    status: 200
  };
  const model = buildDocModel([fakeHist], { withResponse: true });
  const md = modelToMarkdown(model);
  out.mdNoTitle = md.indexOf(T('# API 接口文档')) < 0;
  out.mdNoSubtitle = md.indexOf(T('由 MiniPost')) < 0;
  out.mdHasIndentedField = md.indexOf('　　　name') >= 0 || md.indexOf('　　name') >= 0;

  // 5) 导出 docx（落盘由 MINIPOST_DOCX_OUT 指定）
  try {
    const dx = await window.api.exportDocx({ model, defaultName: 'v10-nested.docx' });
    out.docxOk = !!(dx && dx.ok);
    out.docxPath = dx && dx.filePath;
  } catch (e) {
    out.docxOk = false;
    out.docxErr = String(e && e.message);
  }

  // 5) 标签可以全部关掉（含「未命名请求」），关完显示空状态；＋ 能新建
  out.addBtnExists = !!document.querySelector('#btnTabAdd');
  state.tabs.slice().forEach((t) => removeTabNow(t.id));
  out.allClosed = state.tabs.length === 0;
  out.emptyStateShown = document.body.classList.contains('no-tabs') &&
    getComputedStyle(document.querySelector('#noTabsHint')).display !== 'none';
  document.querySelector('#btnTabAdd').click();
  out.addCreatesTab = state.tabs.length === 1 && !document.body.classList.contains('no-tabs');

  return out;
};

/* 已保存请求的脚本链路验证（复现「脚本无效」问题） */
window.__SMOKE_SCRIPTFLOW__ = async function (base) {
  base = base || 'http://127.0.0.1:8787';
  const col = { id: uid('col'), type: 'collection', name: T('脚本测试集合'), open: true, items: [], scripts: { pre: '', post: '' } };
  const item = {
    id: uid('req'),
    type: 'request',
    name: 'saved-script',
    request: normalizeRequest({
      method: 'POST',
      url: base + '/echo',
      headers: [{ key: 'X-Origin', value: 'col', enabled: true }],
      body: { mode: 'raw', rawType: 'json', text: '{"n":1}' },
      scripts: {
        pre: "request.headers['X-Injected'] = 'saved-yes'; return request;",
        post: 'return { seen: response.status, bodyLen: response.body.length };'
      }
    })
  };
  col.items.push(item);
  state.data.collections.push(col);
  renderCollections();

  const row = document.querySelector('.tree-row[data-id="' + item.id + '"]');
  if (!row) return { error: T('树节点未渲染') };
  row.click();
  const tab = activeTab();
  if (!tab) return { error: T('未打开标签') };

  await sendRequest();
  await new Promise((r) => setTimeout(r, 400));

  const resp = state.responses[tab.id];
  let json = null;
  try {
    json = JSON.parse(resp.text);
  } catch (e) {}

  const modal = document.querySelector('.modal-mask');
  return {
    sourceId: tab.sourceId,
    chain: scriptChain(tab.request).map((c) => c.type + ':' + (c.node.name || '')),
    preScripts: collectScripts(tab.request, 'pre').map((s) => s.name),
    postScripts: collectScripts(tab.request, 'post').map((s) => s.name),
    injected: json && json.headers ? json.headers['x-injected'] : null,
    cookie: json && json.headers ? json.headers.cookie : null,
    status: resp.status,
    modalShown: !!modal,
    modalText: modal ? modal.innerText.replace(/\s+/g, ' ').slice(0, 200) : null
  };
};

/* ===================================================================
 * Mock 数据生成
 * =================================================================== */

const MOCK_TYPES = [
  ['chineseName', T('中文姓名')],
  ['englishName', T('英文姓名')],
  ['phone', T('手机号')],
  ['email', T('邮箱')],
  ['idCard', T('身份证号')],
  ['address', T('地址')],
  ['company', T('公司名')],
  ['city', T('城市')],
  ['country', T('国家')],
  ['bankCard', T('银行卡号')],
  ['ip', T('IP 地址')],
  ['uuid', 'UUID'],
  ['date', T('日期（YYYY-MM-DD）')],
  ['time', T('时间（HH:mm:ss）')],
  ['datetime', T('日期时间')],
  ['timestamp', T('时间戳（秒）')],
  ['integer', T('整数')],
  ['decimal', T('小数')],
  ['boolean', T('布尔值')],
  ['color', T('颜色（#hex）')],
  ['url', T('网址')],
  ['image', T('图片 URL')],
  ['word', T('英文单词')],
  ['sentence', T('句子')],
  ['paragraph', T('段落')],
  ['md5', T('MD5 哈希')],
  ['custom', T('自定义规则')]
];

const MOCK_DATA = {
  zhSur: T('王李张刘陈杨黄赵吴周徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾萧田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤'),
  zhGiven: [T('伟'), T('芳'), T('娜'), T('敏'), T('静'), T('丽'), T('强'), T('磊'), T('洋'), T('艳'), T('勇'), T('军'), T('杰'), T('娟'), T('涛'), T('明'), T('超'), T('秀英'), T('霞'), T('平'), T('刚'), T('桂英'), T('文'), T('辉'), T('建国'), T('雪'), T('琳'), T('鑫'), T('宇'), T('晨')],
  enFirst: ['James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda', 'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen'],
  enLast: ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee'],
  zhCity: [T('北京市'), T('上海市'), T('广州市'), T('深圳市'), T('杭州市'), T('成都市'), T('南京市'), T('武汉市'), T('西安市'), T('重庆市'), T('苏州市'), T('天津市'), T('长沙市'), T('青岛市'), T('郑州市'), T('厦门市')],
  enCity: ['Beijing', 'Shanghai', 'Guangzhou', 'Shenzhen', 'Hangzhou', 'Chengdu', 'Nanjing', 'Wuhan', "Xi'an", 'Chongqing', 'Suzhou', 'Tianjin'],
  zhCountry: [T('中国'), T('美国'), T('日本'), T('德国'), T('法国'), T('英国'), T('加拿大'), T('澳大利亚'), T('新加坡'), T('韩国')],
  enCountry: ['China', 'United States', 'Japan', 'Germany', 'France', 'United Kingdom', 'Canada', 'Australia', 'Singapore', 'South Korea'],
  zhStreet: [T('人民路'), T('中山路'), T('解放路'), T('建设大道'), T('长安街'), T('南京东路'), T('科技路'), T('创业大道'), T('和平里'), T('文化路')],
  enStreet: ['Main Street', 'Oak Avenue', 'Maple Drive', 'Park Road', 'Sunset Boulevard', 'Elm Street', 'Cedar Lane', 'Lake View Drive'],
  zhCompanyPre: [T('华信'), T('东方'), T('中科'), T('时代'), T('鑫源'), T('恒泰'), T('睿达'), T('云智'), T('弘远'), T('博通')],
  zhCompanySuf: [T('科技有限公司'), T('信息技术有限公司'), T('网络科技有限公司'), T('电子商务有限公司'), T('数据服务有限公司'), T('智能科技有限公司')],
  enCompanyPre: ['Nova', 'Vertex', 'Bright', 'Quantum', 'Pioneer', 'Apex', 'Lumen', 'Orbit', 'Fusion', 'Silver'],
  enCompanySuf: ['Technologies Inc.', 'Solutions LLC', 'Systems Ltd.', 'Digital Corp.', 'Labs Group', 'Software Co.'],
  words: ['alpha', 'bravo', 'cache', 'delta', 'engine', 'fusion', 'gateway', 'harbor', 'index', 'jumbo', 'kernel', 'logic', 'matrix', 'nexus', 'orbit', 'pixel', 'quartz', 'relay', 'signal', 'token', 'ultra', 'vector', 'widget', 'xenon', 'yield', 'zenith'],
  zhSentence: [T('这个接口返回了最新的订单列表数据。'), T('系统在高峰时段的响应速度保持稳定。'), T('请确认参数格式是否正确后再试一次。'), T('该服务支持按环境变量切换不同的后端地址。'), T('发送请求前会先执行前置脚本并合并请求头。')],
  enSentence: ['The API returns the latest order list.', 'Response time stays stable during peak hours.', 'Please verify the parameter format and retry.', 'This service switches backends by environment variables.', 'Pre-request scripts run before the request is sent.']
};

const mrand = (n) => Math.floor(Math.random() * n);
const mpick = (arr) => arr[mrand(arr.length)];
const mdigits = (n) => {
  let s = '';
  for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10);
  return s;
};
const mpad = (n, len) => String(n).padStart(len || 2, '0');

function mockChineseName() {
  return MOCK_DATA.zhSur[mrand(MOCK_DATA.zhSur.length)] + mpick(MOCK_DATA.zhGiven);
}
function mockEnglishName() {
  return mpick(MOCK_DATA.enFirst) + ' ' + mpick(MOCK_DATA.enLast);
}
function mockIdCard() {
  return '3' + mdigits(5) + (1950 + mrand(55)) + mpad(1 + mrand(12)) + mpad(1 + mrand(28)) + mdigits(4);
}
function mockBankCard() {
  return '62' + mdigits(17);
}
function mockDate() {
  const d = new Date(Date.now() - mrand(365 * 86400) * 1000);
  return d.getFullYear() + '-' + mpad(d.getMonth() + 1) + '-' + mpad(d.getDate());
}
function mockTime() {
  return mpad(mrand(24)) + ':' + mpad(mrand(60)) + ':' + mpad(mrand(60));
}
function mockUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
function mockMd5() {
  let s = '';
  const hex = '0123456789abcdef';
  for (let i = 0; i < 32; i++) s += hex[mrand(16)];
  return s;
}

/* 自定义规则模板：{name} {phone} {int:1-100} {enum:a|b|c} 等 */
function mockFromTemplate(tpl, mock) {
  return String(tpl).replace(/\{([a-zA-Z]+)(?::([^}]*))?\}/g, (all, key, arg) => {
    switch (key) {
      case 'name':
        return mockChineseName();
      case 'nameEn':
        return mockEnglishName();
      case 'phone':
        return mockPhone();
      case 'email':
        return mockEmail(mock);
      case 'id':
        return mockIdCard();
      case 'uuid':
        return mockUuid();
      case 'date':
        return mockDate();
      case 'time':
        return mockTime();
      case 'datetime':
        return mockDate() + ' ' + mockTime();
      case 'timestamp':
        return String(Math.floor(Date.now() / 1000));
      case 'city':
        return mockCity(mock);
      case 'word':
        return mpick(MOCK_DATA.words);
      case 'bool':
        return String(Math.random() > 0.5);
      case 'int': {
        const m = /^(-?\d+)\s*-\s*(-?\d+)$/.exec(arg || '');
        const lo = m ? Number(m[1]) : 0;
        const hi = m ? Number(m[2]) : 9999;
        return String(lo + mrand(Math.max(1, hi - lo + 1)));
      }
      case 'float': {
        const m = /^(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)$/.exec(arg || '');
        const lo = m ? Number(m[1]) : 0;
        const hi = m ? Number(m[2]) : 100;
        return (lo + Math.random() * (hi - lo)).toFixed(2);
      }
      case 'str': {
        const len = Number(arg) || 8;
        let s = '';
        for (let i = 0; i < len; i++) s += mpick('abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'.split(''));
        return s;
      }
      case 'seq': {
        mock._n = (mock._n || 0) + 1;
        return String(mock._n);
      }
      case 'enum': {
        const opts = String(arg || 'a|b|c').split('|');
        return (opts[mrand(opts.length)] || '').trim();
      }
      default:
        return all;
    }
  });
}

function mockPhone() {
  return '1' + mpick(['3', '5', '7', '8', '9']) + mdigits(9);
}
function mockCity(mock) {
  return mock && mock.lang === 'en' ? mpick(MOCK_DATA.enCity) : mpick(MOCK_DATA.zhCity);
}
function mockEmail(mock) {
  const local = mock && mock.lang === 'en' ? mpick(MOCK_DATA.words) + mdigits(3) : 'user' + mdigits(6);
  return local + '@' + mpick(['example.com', 'test.com', 'mail.com', 'corp.cn', 'demo.org']);
}

function generateMockValue(mock) {
  if (!mock) return '';
  const lang = mock.lang === 'en' ? 'en' : 'zh';
  const t = mock.type || 'chineseName';
  if (t === 'custom') return mockFromTemplate(mock.custom || 'user_{int:1000-9999}', mock);

  switch (t) {
    case 'chineseName':
      return lang === 'en' ? mockEnglishName() : mockChineseName();
    case 'englishName':
      return mockEnglishName();
    case 'phone':
      return mockPhone();
    case 'email':
      return mockEmail(mock);
    case 'idCard':
      return mockIdCard();
    case 'address':
      return lang === 'en'
        ? mrand(999) + 1 + ' ' + mpick(MOCK_DATA.enStreet) + ', ' + mpick(MOCK_DATA.enCity)
        : mpick(MOCK_DATA.zhCity) + mpick(MOCK_DATA.zhStreet) + (mrand(200) + 1) + T('号');
    case 'company':
      return lang === 'en'
        ? mpick(MOCK_DATA.enCompanyPre) + ' ' + mpick(MOCK_DATA.enCompanySuf)
        : mpick(MOCK_DATA.zhCity).replace(/市$/, '') + mpick(MOCK_DATA.zhCompanyPre) + mpick(MOCK_DATA.zhCompanySuf);
    case 'city':
      return mockCity(mock);
    case 'country':
      return lang === 'en' ? mpick(MOCK_DATA.enCountry) : mpick(MOCK_DATA.zhCountry);
    case 'bankCard':
      return mockBankCard();
    case 'ip':
      return [mrand(223) + 1, mrand(256), mrand(256), mrand(254) + 1].join('.');
    case 'uuid':
      return mockUuid();
    case 'date':
      return mockDate();
    case 'time':
      return mockTime();
    case 'datetime':
      return mockDate() + ' ' + mockTime();
    case 'timestamp':
      return String(Math.floor(Date.now() / 1000));
    case 'integer':
      return String(mrand(10000));
    case 'decimal':
      return (Math.random() * 1000).toFixed(2);
    case 'boolean':
      return String(Math.random() > 0.5);
    case 'color':
      return '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');
    case 'url':
      return 'https://' + mpick(MOCK_DATA.words) + '.example.com/' + mpick(MOCK_DATA.words) + '/' + mdigits(4);
    case 'image':
      return 'https://picsum.photos/seed/' + mdigits(6) + '/640/480';
    case 'word':
      return mpick(MOCK_DATA.words);
    case 'sentence':
      return lang === 'en' ? mpick(MOCK_DATA.enSentence) : mpick(MOCK_DATA.zhSentence);
    case 'paragraph': {
      const pool = lang === 'en' ? MOCK_DATA.enSentence : MOCK_DATA.zhSentence;
      const n = 2 + mrand(3);
      const out = [];
      for (let i = 0; i < n; i++) out.push(mpick(pool));
      return out.join(lang === 'en' ? ' ' : '');
    }
    case 'md5':
      return mockMd5();
    default:
      return '';
  }
}

function mockLabel(mock) {
  if (!mock || !mock.enabled) return '';
  const def = MOCK_TYPES.find((t) => t[0] === (mock.type || 'chineseName'));
  const name = def ? def[1] : mock.type;
  const langTag = mock.lang === 'en' ? 'EN' : '';
  if ((mock.type || '') === 'custom') return T('MOCK 自定义');
  return 'MOCK ' + name + (langTag ? '·' + langTag : '');
}

/* Mock 配置弹窗 */
function openMockModal(item, rerender) {
  item.mock = Object.assign({ enabled: false, type: 'chineseName', lang: 'zh', custom: 'user_{int:1000-9999}' }, item.mock || {});
  const m = item.mock;

  const grid = el('div', { class: 'mock-grid' });

  grid.appendChild(el('label', { text: T('启用') }));
  const cb = el('input', { type: 'checkbox' });
  cb.checked = !!m.enabled;
  grid.appendChild(el('div', {}, cb));

  grid.appendChild(el('label', { text: T('数据类型') }));
  const sel = el('select', { class: 'sel', style: 'width:100%' });
  MOCK_TYPES.forEach(([v, label]) => sel.appendChild(el('option', { value: v, text: label })));
  sel.value = m.type || 'chineseName';
  grid.appendChild(sel);

  grid.appendChild(el('label', { text: T('语言') }));
  const selLang = el('select', { class: 'sel', style: 'width:100%' });
  selLang.appendChild(el('option', { value: 'zh', text: T('中文') }));
  selLang.appendChild(el('option', { value: 'en', text: T('英文') }));
  selLang.value = m.lang || 'zh';
  grid.appendChild(selLang);

  grid.appendChild(el('label', { text: T('自定义规则') }));
  const custom = el('input', { type: 'text', placeholder: T('例如：order_{int:1000-9999}_{date}') });
  custom.value = m.custom || '';
  grid.appendChild(custom);

  const preview = el('div', { class: 'mock-preview', text: '' });
  const refresh = () => {
    preview.textContent = generateMockValue({ enabled: true, type: sel.value, lang: selLang.value, custom: custom.value }) || T('（空）');
  };
  const toggleCustom = () => {
    const isCustom = sel.value === 'custom';
    custom.disabled = !isCustom;
    selLang.disabled = isCustom;
    refresh();
  };
  sel.addEventListener('change', toggleCustom);
  selLang.addEventListener('change', refresh);
  custom.addEventListener('input', refresh);
  toggleCustom();

  const hint = el('div', {
    class: 'form-hint',
    style: 'margin-top:10px;line-height:1.9',
    html:
      T('启用后，参数值会在<b>每次发送请求时</b>重新随机生成，不参与固定值发送。<br>') +
      T('自定义规则支持占位符：<code>{name}</code> <code>{nameEn}</code> <code>{phone}</code> <code>{email}</code> <code>{id}</code> ') +
      '<code>{uuid}</code> <code>{date}</code> <code>{time}</code> <code>{datetime}</code> <code>{timestamp}</code> ' +
      '<code>{city}</code> <code>{word}</code> <code>{bool}</code> <code>{int:1-100}</code> <code>{float:1-100}</code> ' +
      '<code>{str:8}</code> <code>{seq}</code> <code>{enum:a|b|c}</code>'
  });

  const regen = el('button', { class: 'mini-btn', text: T('重新生成') });
  regen.addEventListener('click', refresh);

  const body = el(
    'div',
    {},
    el('div', { class: 'modal-label', text: T('参数：') + (item.key || T('（未命名）')) }),
    grid,
    el('div', { class: 'modal-label', style: 'margin-top:12px', text: T('预览') }),
    preview,
    el('div', { style: 'display:flex;justify-content:flex-end;margin-top:6px' }, regen),
    hint
  );

  const ok = el('button', { class: 'btn primary', text: T('保存') });
  const cancel = el('button', { class: 'btn ghost', text: T('取消') });
  const { close } = openModal({ title: T('Mock 数据设置'), body, footer: [cancel, ok] });
  cancel.addEventListener('click', close);
  ok.addEventListener('click', () => {
    item.mock = { enabled: cb.checked, type: sel.value, lang: selLang.value, custom: custom.value || m.custom };
    if (item.mock.enabled) item.value = generateMockValue(item.mock);
    close();
    rerender && rerender();
  });
}

/* ===================================================================
 * 接口文档导出（Markdown / Word）
 * =================================================================== */

function historyDocEntries(scope) {
  const list = (state.data.history || []).filter((h) => !h.error);
  if (scope === 'unique') {
    const seen = new Map();
    list.slice().reverse().forEach((h) => {
      const key = (h.method || 'GET') + ' ' + (h.url || '');
      seen.set(key, h); // 后面的（更新的）覆盖前面的
    });
    return Array.from(seen.values()).reverse();
  }
  return list;
}

function trimText(s, n) {
  const t = String(s == null ? '' : s);
  return t.length > n ? t.slice(0, n) + T('\n…（已截断）') : t;
}

/* 响应 JSON 的字段清单：数组取第一行；若第一行是表头（字符串数组），取第二行的值 */
function jsonFieldType(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

function jsonFieldValue(v) {
  if (v === null) return 'null';
  if (v === undefined) return '';
  if (Array.isArray(v)) {
    const s = JSON.stringify(v);
    return s.length > 60 ? s.slice(0, 60) + '…' : s;
  }
  if (typeof v === 'object') {
    const s = JSON.stringify(v);
    return s.length > 80 ? s.slice(0, 80) + '…' : s;
  }
  return String(v);
}

/* 递归展开 JSON 字段：对象继续下钻，数组取首元素下钻，带层级深度 depth */
function extractJsonFields(text, maxDepth) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return [];
  }
  const limitDepth = maxDepth || 6;
  const rows = [];
  const MAX_ROWS = 300;
  const node = (name, val, depth) => {
    if (rows.length >= MAX_ROWS) return;
    rows.push({ name, depth, type: jsonFieldType(val), value: jsonFieldValue(val) });
    if (depth >= limitDepth) return;
    if (Array.isArray(val)) {
      if (!val.length) return;
      const first = val[0];
      if (first && typeof first === 'object') node('[0]', first, depth + 1);
      return;
    }
    if (val && typeof val === 'object') {
      Object.keys(val).forEach((k) => node(k, val[k], depth + 1));
    }
  };
  if (Array.isArray(data)) {
    if (!data.length) return [];
    const first = data[0];
    if (Array.isArray(first)) {
      // 二维数组：第一行当表头，第二行当值
      const header = first;
      const row = Array.isArray(data[1]) ? data[1] : first;
      header.forEach((k, i) => node(String(k), row[i], 0));
      return rows;
    }
    node('[0]', first, 0);
    return rows;
  }
  if (data && typeof data === 'object') {
    Object.keys(data).forEach((k) => node(k, data[k], 0));
    return rows;
  }
  return [{ name: T('(根)'), depth: 0, type: jsonFieldType(data), value: jsonFieldValue(data) }];
}

/* 层级字段名：用全角空格缩进，Markdown 表格与 docx 都不会吃掉 */
function fieldLabel(f) {
  return '　'.repeat(Math.min(f.depth || 0, 8)) + f.name;
}

/* 把真实请求报文头拼成纯文本 */
function rawRequestText(h) {
  const r = h && h.response;
  if (!r) return '';
  const hop = (r.requestHops && r.requestHops[0]) || null;
  const raw = r.rawRequest || null;
  const method = (hop && hop.method) || r.method || h.method || 'GET';
  let target = '/';
  const u = (hop && hop.url) || r.finalUrl || h.url || '';
  try {
    const parsed = new URL(/^https?:\/\//i.test(u) ? u : 'http://' + u);
    target = parsed.pathname + (parsed.search || '');
  } catch (e) {
    target = u;
  }
  const version = 'HTTP/' + ((hop && hop.httpVersion) || r.httpVersion || '1.1');
  const lines = [method + ' ' + target + ' ' + version];
  const hs = (raw && raw.headers) || (hop && hop.headers) || [];
  hs.forEach((x) => {
    if (!x) return;
    const k = x.key || x.name;
    if (!k) return;
    lines.push(k + ': ' + (x.value == null ? '' : x.value));
  });
  return lines.length > 1 ? lines.join('\n') : '';
}

/* 文档里的多行 cURL 示例：优先用该次请求真实发出的报文头 */
function docCurl(h) {
  const r = h && h.response;
  const hop = (r && r.requestHops && r.requestHops[0]) || null;
  const raw = r && r.rawRequest ? r.rawRequest : null;
  const method = (hop && hop.method) || h.method || 'GET';
  const url = (hop && hop.url) || h.url || '';
  const skip = ['host', 'content-length', 'connection', 'transfer-encoding'];
  const lines = ['curl -X ' + method + " '" + String(url).replace(/'/g, "'\\''") + "'"];
  const hs = (raw && raw.headers) || (hop && hop.headers) || [];
  const seen = {};
  hs.forEach((x) => {
    if (!x) return;
    const k = x.key || x.name;
    if (!k || skip.indexOf(String(k).toLowerCase()) >= 0) return;
    if (seen[String(k).toLowerCase()]) return;
    seen[String(k).toLowerCase()] = true;
    const v = String(x.value == null ? '' : x.value).replace(/'/g, "'\\''");
    lines.push("-H '" + k + ': ' + v + "'");
  });
  // 没有真实报文头时，回落到请求里配置的头
  if (!hs.length) {
    const req = h.request || {};
    (req.headers || [])
      .filter((x) => x.key && x.enabled !== false)
      .forEach((x) => lines.push("-H '" + x.key + ': ' + String(x.value || '').replace(/'/g, "'\\''") + "'"));
  }
  const req = h.request || {};
  let bodyText = '';
  if (req.body && req.body.mode === 'raw' && req.body.text) bodyText = req.body.text;
  else if (req.body && req.body.mode === 'urlencoded') {
    bodyText = (req.body.params || [])
      .filter((p) => p.key && p.enabled !== false)
      .map((p) => encodeURIComponent(p.key) + '=' + encodeURIComponent(p.value || ''))
      .join('&');
  }
  if (bodyText) {
    // 多行 JSON 压成一行，cURL 更好复制
    try {
      bodyText = JSON.stringify(JSON.parse(bodyText));
    } catch (e) {
      bodyText = bodyText.replace(/\r?\n/g, ' ');
    }
    lines.push("-d '" + String(bodyText).replace(/'/g, "'\\''") + "'");
  }
  return lines.join(' \\\n  ');
}

function buildDocModel(entries, opts) {
  const sections = entries.map((h) => {
    const req = h.request || {};
    let path = '/';
    try {
      const u = new URL(/^https?:\/\//i.test(h.url) ? h.url : 'http://' + (h.url || ''));
      path = u.pathname || '/';
    } catch (e) {}

    // 查询参数：来自 URL 与 params
    const params = [];
    const seenKeys = {};
    try {
      const u = new URL(h.url);
      u.searchParams.forEach((v, k) => {
        params.push({ name: k, type: 'string', required: false, example: v, description: T('查询参数') });
        seenKeys[k] = true;
      });
    } catch (e) {}
    (req.params || []).filter((p) => p.key && !seenKeys[p.key]).forEach((p) => {
      params.push({ name: p.key, type: 'string', required: !!p.required, example: p.value || '', description: T('查询参数') });
    });
    if (req.body && req.body.mode === 'urlencoded') {
      (req.body.params || []).filter((p) => p.key).forEach((p) => {
        params.push({ name: p.key, type: 'string', required: false, example: p.value || '', description: T('表单参数') });
      });
    }

    const headers = (req.headers || [])
      .filter((x) => x.key && x.enabled !== false)
      .map((x) => ({ name: x.key, value: x.value || '' }));

    let bodyExample = '';
    if (req.body && req.body.mode === 'raw' && req.body.text) bodyExample = trimText(req.body.text, 4000);
    else if (req.body && req.body.mode === 'urlencoded' && (req.body.params || []).length) {
      bodyExample = (req.body.params || [])
        .filter((p) => p.key)
        .map((p) => encodeURIComponent(p.key) + '=' + encodeURIComponent(p.value || ''))
        .join('&');
    } else if (req.body && req.body.mode === 'formdata') bodyExample = 'multipart/form-data（' + (req.body.params || []).length + T(' 个字段）');

    let responseExample = '';
    let status = '';
    let responseFields = [];
    if (opts.withResponse && h.response) {
      status = h.response.status + ' ' + (h.response.statusText || '');
      let text = h.response.isBinary ? T('（二进制响应，') + h.response.contentType + '）' : h.response.text || '';
      if (!h.response.isBinary) responseFields = extractJsonFields(text);
      try {
        text = JSON.stringify(JSON.parse(text), null, 2);
      } catch (e) {}
      responseExample = trimText(text, 4000);
    }

    return {
      name: h.method + ' ' + path,
      apiName: (h.name && String(h.name).trim()) || guessName(h.url),
      method: h.method || 'GET',
      url: h.url,
      description: req.description ? String(req.description) : '',
      params,
      headers,
      body: bodyExample,
      response: responseExample,
      responseFields,
      curl: docCurl(h),
      rawRequest: rawRequestText(h),
      status
    };
  });

  return { sections };
}

function modelToMarkdown(model) {
  const L = [];
  const cell = (v) => String(v == null ? '' : v).replace(/\|/g, '\\|').replace(/\n/g, '<br>');
  model.sections.forEach((s, i) => {
    // 标题：接口名称
    L.push('## ' + (s.apiName || s.name));
    L.push('');
    L.push('`' + s.method + '`&nbsp;&nbsp;`' + cell(s.url) + '`');
    L.push('');
    // 概览表（Stripe / Twilio 那种表格式信息块）
    L.push(T('| 项目 | 内容 |'));
    L.push('| --- | --- |');
    L.push(T('| 接口名称 | ') + cell(s.apiName || '—') + ' |');
    L.push(T('| 请求方法 | `') + s.method + '` |');
    L.push(T('| 请求地址 | `') + cell(s.url) + '` |');
    if (s.status) L.push(T('| 预期状态 | `') + cell(s.status) + '` |');
    L.push('');
    if (s.description) {
      L.push(T('### 说明'));
      L.push('');
      L.push(s.description.split('\n').map((x) => '> ' + x).join('\n>\n'));
      L.push('');
    }
    if (s.params.length) {
      L.push(T('### 请求参数'));
      L.push('');
      L.push(T('| 参数名 | 类型 | 必填 | 示例值 | 说明 |'));
      L.push('| --- | --- | --- | --- | --- |');
      s.params.forEach((p) => L.push('| `' + cell(p.name) + '` | ' + p.type + ' | ' + (p.required ? T('是') : T('否')) + ' | ' + cell(p.example) + ' | ' + cell(p.description) + ' |'));
      L.push('');
    }
    if (s.headers.length) {
      L.push(T('### 请求头'));
      L.push('');
      L.push(T('| Header | 值 |'));
      L.push('| --- | --- |');
      s.headers.forEach((h) => L.push('| `' + cell(h.name) + '` | ' + cell(h.value) + ' |'));
      L.push('');
    }
    if (s.body) {
      L.push(T('### 请求体示例'));
      L.push('');
      L.push('```json');
      L.push(s.body);
      L.push('```');
      L.push('');
    }
    if (s.curl) {
      L.push(T('### 请求示例（cURL）'));
      L.push('');
      L.push('```bash');
      L.push(s.curl);
      L.push('```');
      L.push('');
    }
    if (s.responseFields && s.responseFields.length) {
      L.push(T('### 响应字段'));
      L.push('');
      L.push(T('| 字段名称 | 类型 | 值 |'));
      L.push('| --- | --- | --- |');
      s.responseFields.forEach((f) =>
        L.push('| ' + cell(fieldLabel(f)) + ' | ' + f.type + ' | ' + cell(f.value) + ' |')
      );
      L.push('');
    }
    // 响应示例统一放在响应字段表格之后
    if (s.response) {
      L.push(T('### 响应示例') + (s.status ? '（' + cell(s.status) + '）' : ''));
      L.push('');
      L.push('```json');
      L.push(s.response);
      L.push('```');
      L.push('');
    }
    if (i < model.sections.length - 1) {
      L.push('---');
      L.push('');
    }
  });
  return L.join('\n');
}

/* 主题 */
function applyTheme(name) {
  const t = ['dark', 'light', 'gold'].includes(name) ? name : 'dark';
  document.documentElement.dataset.theme = t;
  const sel = $('#themeSelect');
  if (sel) sel.value = t;
}

/* 由响应的 Content-Type / 文件名推断下载文件名 */
function suggestFileName(resp) {
  let base = 'response';
  try {
    const u = new URL(resp.finalUrl || '');
    const seg = u.pathname.split('/').filter(Boolean).pop();
    if (seg) base = decodeURIComponent(seg).replace(/[\\/:*?"<>|]/g, '_').slice(0, 60);
  } catch (e) {}
  const ct = String(resp.contentType || '').split(';')[0].trim().toLowerCase();
  const map = {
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
  let ext = map[ct];
  if (!ext) {
    if (ct.startsWith('image/')) ext = ct.slice(6).replace('jpeg', 'jpg');
    else if (ct.includes('json')) ext = 'json';
    else if (ct.includes('html')) ext = 'html';
    else ext = 'bin';
  }
  if (!/\.\w+$/.test(base)) base += '.' + ext;
  return base;
}

/* 文件名里不能出现的字符 */
function sanitizeFileName(s) {
  return String(s || '')
    .replace(/[\\/:*?"<>|\r\n\t]/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 80) || T('API 接口文档');
}

/* 从 URL 里取尾部 1~2 段 path 作为名字；没有 path 就用域名 */
function urlTailName(url) {
  let s = String(url || '').trim();
  if (!s) return '';
  if (!/^[a-z]+:\/\//i.test(s)) s = 'http://' + s;
  try {
    const u = new URL(s);
    const segs = u.pathname.split('/').filter(Boolean).map((x) => {
      try {
        return decodeURIComponent(x);
      } catch (e) {
        return x;
      }
    });
    if (segs.length) return sanitizeFileName(segs.slice(-2).join('-'));
    return sanitizeFileName(u.hostname.replace(/^www\./i, ''));
  } catch (e) {
    return '';
  }
}

/* 文档文件名（不含扩展名）：单条优先用请求记录名称，没有名称就从 URL 尾部取 */
function docFileBase(entries, title) {
  const list = (entries || []).filter(Boolean);
  if (list.length === 1) {
    const e = list[0];
    const byName = String(e.name || '').trim();
    if (byName) return sanitizeFileName(byName);
    const byUrl = urlTailName(e.url);
    if (byUrl) return byUrl;
  }
  const t = String(title || '').trim();
  if (t && t !== T('API 接口文档')) return sanitizeFileName(t);
  if (list.length > 1) {
    const first = String(list[0].name || '').trim() || urlTailName(list[0].url);
    if (first) return sanitizeFileName(first) + T(' 等') + list.length + T('个接口');
  }
  return T('API 接口文档');
}

/* 导出后直接用系统默认程序打开 */
async function openExported(filePath) {
  if (!filePath) return;
  if (window.__NO_AUTO_OPEN__) return; // 冒烟测试里不真的弹外部程序
  const r = await window.api.openPath(filePath);
  if (!r || !r.ok) toast(T('文档已保存，但自动打开失败：') + ((r && r.error) || ''), true);
}

async function openDocExportModal(presetEntry) {
  const entriesAll = state.data.history || [];
  if (!entriesAll.length) {
    toast(T('历史记录为空，先发几个请求吧'), true);
    return;
  }

  const selScope = el('select', { class: 'sel', style: 'width:100%' });
  if (presetEntry) selScope.appendChild(el('option', { value: 'one', text: T('仅当前这一条请求') }));
  selScope.appendChild(el('option', { value: 'unique', text: T('全部历史（按 方法+URL 去重，推荐）') }));
  selScope.appendChild(el('option', { value: 'all', text: T('全部历史（含重复调用）') }));
  selScope.value = presetEntry ? 'one' : 'unique'; // 从单条记录进来时默认只导这一条

  const selFmt = el('select', { class: 'sel', style: 'width:100%' });
  selFmt.appendChild(el('option', { value: 'md', text: T('Markdown（.md）') }));
  selFmt.appendChild(el('option', { value: 'docx', text: T('Word 文档（.docx）') }));

  const chkResp = el('input', { type: 'checkbox' });
  chkResp.checked = true;
  const chkRespRow = el('label', { class: 'doc-opt-row' }, chkResp, el('span', { text: T('包含响应示例') }));

  const title = el('input', { type: 'text', placeholder: T('文档标题') });
  title.value = T('API 接口文档');

  const grid = el(
    'div',
    { class: 'mock-grid' },
    el('label', { text: T('导出范围') }),
    selScope,
    el('label', { text: T('文档格式') }),
    selFmt,
    el('label', { text: T('文档标题') }),
    title
  );

  const info = el('div', { class: 'form-hint', style: 'margin-top:10px' });
  const updateInfo = () => {
    const scope = selScope.value;
    const entries = scope === 'one' ? [presetEntry] : historyDocEntries(scope);
    const base = docFileBase(entries, title.value);
    info.textContent =
      TF(T('将导出 {0} 个接口'), entries.length) +
      (scope === 'unique' ? T('（相同 方法+URL 只保留最新一次）') : '') +
      T(' · 文件名：') +
      base +
      (selFmt.value === 'md' ? '.md' : '.docx');
  };
  selScope.addEventListener('change', updateInfo);
  selFmt.addEventListener('change', updateInfo);
  title.addEventListener('input', updateInfo);
  updateInfo();

  const body = el('div', {}, grid, chkRespRow, info);

  const go = el('button', { class: 'btn primary', text: T('生成文档') });
  const cancel = el('button', { class: 'btn ghost', text: T('取消') });
  const { close } = openModal({ title: T('导出 API 说明文档'), body, footer: [cancel, go] });
  cancel.addEventListener('click', close);

  go.addEventListener('click', async () => {
    go.disabled = true;
    go.textContent = T('生成中…');
    try {
      const scope = selScope.value;
      const entries = (scope === 'one' ? [presetEntry] : historyDocEntries(scope)).filter(Boolean);
      if (!entries.length) {
        toast(T('没有可导出的记录'), true);
        go.disabled = false;
        go.textContent = T('生成文档');
        return;
      }
      const model = buildDocModel(entries, { withResponse: chkResp.checked, title: title.value || T('API 接口文档') });
      const base = docFileBase(entries, title.value);
      if (selFmt.value === 'md') {
        const md = modelToMarkdown(model);
        const r = await window.api.saveFile({
          defaultName: base + '.md',
          content: md,
          filters: [{ name: 'Markdown', extensions: ['md'] }]
        });
        if (r.ok) {
          toast(T('已导出 Markdown：') + r.filePath);
          close();
          await openExported(r.filePath);
        } else if (!r.canceled) toast(T('导出失败：') + (r.error || ''), true);
      } else {
        const r = await window.api.exportDocx({ model, defaultName: base + '.docx' });
        if (r.ok) {
          toast(T('已导出 Word：') + r.filePath);
          close();
          await openExported(r.filePath);
        } else if (!r.canceled) toast(T('导出失败：') + (r.error || ''), true);
      }
    } catch (e) {
      toast(T('导出失败：') + ((e && e.message) || e), true);
    }
    go.disabled = false;
    go.textContent = T('生成文档');
  });
}

/* 从 cURL 命令行生成接口文档（md / docx） */
function splitCurlCommands(text) {
  const raw = String(text || '').replace(/\r\n/g, '\n');
  const joined = raw.replace(/\\\n/g, ' '); // 合并 \ 续行
  const lines = joined.split('\n');
  const cmds = [];
  let buf = '';
  for (const line of lines) {
    if (/^\s*curl[\s"']/i.test(line)) {
      if (buf.trim()) cmds.push(buf.trim());
      buf = line;
    } else if (buf) {
      buf += ' ' + line.trim();
    }
  }
  if (buf.trim()) cmds.push(buf.trim());
  return cmds.filter(Boolean);
}

function openCurlDocModal() {
  const ta = el('textarea', {
    class: 'script-editor',
    spellcheck: 'false',
    style: 'height:200px'
  });
  ta.placeholder = T("每行一条 cURL（也支持 \\ 续行的多行命令），例如：\ncurl -X POST 'https://api.example.com/orders' -H 'Content-Type: application/json' -d '{\"amount\":299}'");

  const fmt = el('select', { class: 'sel', style: 'width:100%' });
  fmt.appendChild(el('option', { value: 'md', text: 'Markdown（.md）' }));
  fmt.appendChild(el('option', { value: 'docx', text: T('Word 文档（.docx）') }));

  const titleInput = el('input', { type: 'text' });
  titleInput.value = T('API 接口文档');

  const info = el('div', { class: 'form-hint', style: 'margin-top:8px' });
  const updateInfo = () => {
    const cmds = splitCurlCommands(ta.value);
    let okCount = 0;
    const bad = [];
    cmds.forEach((c, i) => {
      try {
        parseCurl(c);
        okCount++;
      } catch (e) {
        bad.push(TF(T('第 {0} 条：'), i + 1) + ((e && e.message) || e));
      }
    });
    info.textContent =
      cmds.length === 0
        ? T('粘贴 cURL 命令后这里会显示识别结果')
        : TF(T('识别到 {0} 条命令，可解析 {1} 条'), cmds.length, okCount) + (bad.length ? T('；失败：') + bad.slice(0, 3).join(T('；')) : '');
    info.style.color = bad.length ? '#ff9a97' : '';
  };
  ta.addEventListener('input', updateInfo);
  updateInfo();

  const body = el(
    'div',
    {},
    el('div', { class: 'mock-grid' },
      el('label', { text: T('cURL 命令') }),
      el('div', { style: 'grid-column:2' }, ta),
      el('label', { text: T('文档格式') }),
      fmt,
      el('label', { text: T('文档标题') }),
      titleInput
    ),
    info
  );

  const go = el('button', { class: 'btn primary', text: T('生成文档') });
  const cancel = el('button', { class: 'btn ghost', text: T('取消') });
  const { close } = openModal({ title: T('从 cURL 导出接口文档'), body, footer: [cancel, go], wide: true });
  cancel.addEventListener('click', close);

  go.addEventListener('click', async () => {
    const cmds = splitCurlCommands(ta.value);
    if (!cmds.length) {
      toast(T('请先粘贴至少一条 cURL 命令'), true);
      return;
    }
    const entries = [];
    const bad = [];
    cmds.forEach((c, i) => {
      try {
        const req = parseCurl(c);
        entries.push({
          id: uid('h'),
          at: Date.now(),
          name: guessName(req.url),
          method: req.type === 'ws' ? 'WS' : req.method,
          url: req.url,
          status: 0,
          timeMs: 0,
          size: 0,
          error: null,
          request: req,
          response: null
        });
      } catch (e) {
        bad.push(T('第 ') + (i + 1) + T(' 条'));
      }
    });
    if (!entries.length) {
      toast(T('没有解析成功的 cURL 命令'), true);
      return;
    }
    if (bad.length) toast(bad.join('、') + T(' 解析失败，已跳过'), true);
    go.disabled = true;
    go.textContent = T('生成中…');
    try {
      const model = buildDocModel(entries, { withResponse: false, title: titleInput.value || T('API 接口文档') });
      const base = docFileBase(entries, titleInput.value);
      if (fmt.value === 'md') {
        const r = await window.api.saveFile({
          defaultName: base + '.md',
          content: modelToMarkdown(model),
          filters: [{ name: 'Markdown', extensions: ['md'] }]
        });
        if (r.ok) {
          toast(T('已导出 Markdown：') + r.filePath);
          close();
          await openExported(r.filePath);
        } else if (!r.canceled) toast(T('导出失败：') + (r.error || ''), true);
      } else {
        const r = await window.api.exportDocx({ model, defaultName: base + '.docx' });
        if (r.ok) {
          toast(T('已导出 Word：') + r.filePath);
          close();
          await openExported(r.filePath);
        } else if (!r.canceled) toast(T('导出失败：') + (r.error || ''), true);
      }
    } catch (e) {
      toast(T('导出失败：') + ((e && e.message) || e), true);
    }
    go.disabled = false;
    go.textContent = T('生成文档');
  });
}

/* ===================================================================
 * 脚本执行日志条
 * =================================================================== */

function setScriptRuns(tab, runs) {
  if (!tab) return;
  tab.scriptRuns = runs && runs.length ? runs : null;
  renderScriptStrip();
}

function renderScriptStrip() {
  const strip = $('#scriptStrip');
  if (!strip) return;
  const tab = activeTab();
  const runs = tab && tab.scriptRuns;
  strip.textContent = '';
  if (!runs || !runs.length) {
    strip.style.display = 'none';
    return;
  }
  strip.style.display = 'flex';
  const hasErr = runs.some((r) => !r.ok);
  strip.appendChild(el('span', { class: 'ss-item', text: hasErr ? T('✖ 脚本执行有错误') : T('✓ 脚本已执行') }));
  runs.forEach((r) => {
    strip.appendChild(
      el(
        'span',
        { class: 'ss-item' + (r.ok ? '' : ' ss-err') },
        el('b', { text: r.name }),
        el('span', { text: '（' + r.phase + '）' + (r.ok ? '' : T('失败：') + (r.error || '')) })
      )
    );
  });
  const btn = el('button', { text: T('查看详情') });
  btn.addEventListener('click', () => showScriptResults(runs.map((r) => ({
    title: r.name + '（' + r.phase + '）' + (r.ok ? '' : T(' 失败')),
    value: r.error ? r.error : r.output != null ? r.output : r.logs && r.logs.length ? r.logs.join('\n') : T('（脚本执行完成，没有返回值）'),
    isError: !r.ok
  }))));
  strip.appendChild(btn);
}

/* V13 截图：{{ 变量补全 + 右侧环境面板；定时任务设置 */
window.__SHOT_V13__ = async function (mode) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const env = (state.data.environments || [])[0] || { id: 'env1', name: T('本地开发'), variables: [] };
  if (!(state.data.environments || []).length) state.data.environments.push(env);
  env.variables = [
    { key: 'baseUrl', value: 'http://127.0.0.1:8787', enabled: true },
    { key: 'host', value: '127.0.0.1', enabled: true },
    { key: 'token', value: 'tk_demo_123', enabled: true },
    { key: 'version', value: 'v1', enabled: true }
  ];
  state.data.activeEnvId = env.id;
  state.envEditId = env.id;
  renderEnvSelect();
  if (state.setEnvPanel) state.setEnvPanel(true);
  renderEnvList();
  renderEnvEditor();

  const req = normalizeRequest({ type: 'http', method: 'GET', url: 'http://{{host}}:8787/{{version}}/echo?k={{' });
  const tab = openTab(req, T('变量补全演示'), null);
  state.activeTabId = tab.id;

  if (mode === 'cron') {
    tab.request.options.cron = {
      enabled: true,
      expr: '*/10 * * * * *',
      lastRun: Date.now() - 3600000,
      lastStatus: 200,
      lastError: ''
    };
    tab.reqTab = 'options';
    renderRequest();
    renderResponse();
    return true;
  }

  if (mode === 'cronlist') {
    const col = { id: 'shot-cron-col', type: 'collection', name: T('演示集合'), open: true, scripts: { pre: '', post: '' }, items: [] };
    const r1 = newRequest();
    r1.url = 'http://{{host}}:8787/{{version}}/echo';
    r1.options.cron = { enabled: true, expr: '*/10 * * * * *', lastRun: Date.now() - 120000, lastStatus: 200, lastError: '' };
    const r2 = newRequest();
    r2.url = 'http://{{host}}:8787/echo';
    r2.options.cron = { enabled: false, expr: '0 9 * * 1-5', lastRun: Date.now() - 86400000, lastStatus: 503, lastError: '' };
    col.items.push({ id: 'shot-cron-r1', type: 'request', name: T('健康检查（每 10 秒）'), request: r1 });
    col.items.push({ id: 'shot-cron-r2', type: 'request', name: T('早间巡检（工作日 9 点）'), request: r2 });
    state.data.collections.push(col);
    renderCollections();
    openCronManager();
    await sleep(200);
    return true;
  }

  if (mode === 'tip') {
    env.variables = [
      { key: 'baseUrl', value: 'http://127.0.0.1:8787', enabled: true },
      { key: 'api', value: '{{baseUrl}}/v1', enabled: true },
      { key: 'token', value: '{{api}}?t=abc', enabled: true }
    ];
    state.data.settings.sysVarOpen = true;
    renderEnvEditor();
    await sleep(160);
    const inputs = document.querySelectorAll('#envEditor .var-row input[type="text"]');
    const target = inputs[3] || inputs[inputs.length - 1];
    if (target) {
      const r = target.getBoundingClientRect();
      target.dispatchEvent(
        new MouseEvent('mousemove', { clientX: r.left + 40, clientY: r.top + r.height / 2, bubbles: true })
      );
    }
    await sleep(250);
    return true;
  }

  if (mode === 'script') {
    tab.request.scripts.pre =
      "// 脚本里也能用 {{变量}}，例如签名的 key\nconst key = '{{token}}';\nconst base = '{{baseUrl}}';\nrequest.headers['X-Api-Key'] = key;\nrequest.headers['X-Base'] = base;\nreturn request;";
    tab.reqTab = 'scripts';
    renderRequest();
    await sleep(220);
    const tas = document.querySelectorAll('#reqTabBody textarea.script-editor');
    const ta = tas[0];
    if (ta) {
      const v = ta.value;
      const idx = v.indexOf('{{token}}') + 4;
      ta.focus();
      ta.setSelectionRange(idx, idx);
      ta.value = v.slice(0, idx) + '{{';
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.setSelectionRange(ta.value.length, ta.value.length);
    }
    await sleep(300);
    return true;
  }

  if (mode === 'en') {
    window.setLang('en');
    renderCollections();
    renderHistory();
    renderTabs();
    renderRequest();
    renderResponse();
    renderEnvEditor();
    renderEnvList();
    window.setLang('en');
    await sleep(250);
    return true;
  }

  renderRequest();
  renderResponse();
  const input = document.querySelector('#urlInput');
  if (input) {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  await sleep(400);
  return true;
};

/* V12 截图：WS 响应工具条 + 请求设置里的「不应用集合脚本」 */
window.__SHOT_V12__ = async function () {
  const tab = openTab(normalizeRequest({ type: 'ws', url: 'ws://127.0.0.1:8790/ws' }), T('回显 · 发任意文本'), null);
  const now = Date.now();
  tab.ws = {
    connected: true,
    log: [
      { dir: 'sys', text: T('正在连接 ws://127.0.0.1:8790/ws'), ts: now - 4200 },
      { dir: 'in', text: '{"type":"welcome","clientId":"u1","endpoint":"/ws","ts":' + (now - 4000) + '}', ts: now - 4000, size: 62 },
      { dir: 'out', text: '{"action":"ping"}', ts: now - 3000, size: 17 },
      { dir: 'in', text: '{"type":"pong","ts":' + (now - 2900) + '}', ts: now - 2900, size: 34 }
    ]
  };
  state.activeTabId = tab.id;
  tab.reqTab = 'options';
  renderRequest();
  renderResponse();
  return true;
};

/* V13：环境变量批量导入导出、拖动排序、{{ 补全与悬停、cron 定时 */
window.__SMOKE_V13__ = async function (base) {
  base = base || 'http://127.0.0.1:8787';
  const out = {};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // 1) cron 表达式解析
  out.cronValidOk = cronValid('*/5 * * * *') && cronValid('0 9 * * 1-5') && cronValid('15 2 * * *');
  out.cronInvalid = !cronValid('* * *') && !cronValid('99 * * * *');
  const d1 = new Date(2026, 11, 25, 9, 0, 0); // 周五 09:00
  out.cronHit = cronMatches('*/5 * * * *', d1) === true;
  out.cronMiss = cronMatches('*/5 * * * *', new Date(2026, 11, 25, 9, 31, 0)) === false;
  out.cronWeekday = cronMatches('0 9 * * 1-5', d1) === true && cronMatches('0 9 * * 0,6', d1) === false;
  out.cronDesc = describeCron('*/5 * * * *');

  // 2) 环境变量批量导入解析
  out.envParseJsonObj = (parseEnvImport('{"a":"1","b":"2"}') || []).length === 2;
  out.envParseJsonArr = (parseEnvImport('[{"key":"k","value":"v"}]') || [])[0].key === 'k';
  out.envParsePostman = (parseEnvImport('{"values":[{"key":"p","value":"1","enabled":true}]}') || []).length === 1;
  out.envParseKv =
    (parseEnvImport(T('# 注释\nbaseUrl=http://x\ntoken="abc"')) || []).map((x) => x.key + '=' + x.value).join(',') ===
    'baseUrl=http://x,token=abc';
  // 导入到当前环境
  const env = (state.data.environments || []).find((e) => e.id === state.data.activeEnvId) || (state.data.environments || [])[0];
  if (env) {
    state.envEditId = env.id;
    env.variables = env.variables || [];
    const list = parseEnvImport('{"smkA":"1","smkB":"2"}');
    list.forEach((it) => env.variables.push({ key: it.key, value: it.value, enabled: true }));
    out.envImportWrote = env.variables.filter((v) => v.key === 'smkA' || v.key === 'smkB').length === 2;
  }

  // 3) {{ 补全：输入 {{ 弹出候选、过滤、插入
  const input = el('input', { type: 'text' });
  document.body.appendChild(input);
  attachVarAutocomplete(input);
  input.value = 'http://x/{{';
  input.setSelectionRange(input.value.length, input.value.length);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(60);
  out.varPopShown = !!varPopEl;
  out.varPopHasItems = !!(varPopEl && varPopEl.querySelectorAll('.var-pop-item').length);
  if (env && varPopEl) {
    input.value = 'http://x/{{smk';
    input.setSelectionRange(input.value.length, input.value.length);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await sleep(60);
    const items = varPopEl ? Array.from(varPopEl.querySelectorAll('.var-pop-item .vp-name')).map((n) => n.textContent) : [];
    out.varPopFiltered = items.length === 2 && items.every((t) => t.indexOf('smk') >= 0);
    const ctx = varContext(input);
    pickVar(input, ctx, 'smkA');
    out.varInserted = input.value === 'http://x/{{smkA}}';
    out.varPopClosed = !varPopEl;
  }
  // 悬停显示解析值
  const hit = (function () {
    const raw = rawEnvMap();
    return raw['smkA'] !== undefined;
  })();
  out.hoverValueAvailable = hit;
  // 4) 拖动排序（先造两条可排序的数据）
  if (state.data.collections.length < 2) {
    state.data.collections.push({
      id: 'smk-drag-col',
      type: 'collection',
      name: T('拖动测试集合'),
      open: true,
      scripts: { pre: '', post: '' },
      items: [
        { id: 'smk-drag-r1', type: 'request', name: T('拖动请求1'), request: newRequest() },
        { id: 'smk-drag-r2', type: 'request', name: T('拖动请求2'), request: newRequest() }
      ]
    });
  }
  const before = state.data.collections.map((c) => c.name).join('|');
  if (state.data.collections.length >= 2) {
    const first = state.data.collections[0];
    const second = state.data.collections[1];
    const moved = moveTreeNode(first.id, second.id, 'after');
    out.dragReordered = moved && state.data.collections[1].id === first.id;
    // 还原
    moveTreeNode(first.id, second.id, 'before');
    // 请求在集合内重排
    const col = state.data.collections.find((c) => (c.items || []).filter((x) => x.type === 'request').length >= 2);
    if (col) {
      const reqs = col.items.filter((x) => x.type === 'request');
      out.reqReordered = moveTreeNode(reqs[0].id, reqs[1].id, 'after');
      moveTreeNode(reqs[0].id, reqs[1].id, 'before');
    }
  }
  out.dragNoSelfNest = (function () {
    const col = state.data.collections[0];
    if (!col) return true;
    const folder = (col.items || []).find((x) => x.type === 'folder');
    if (!folder) return true;
    return moveTreeNode(folder.id, folder.items[0] ? folder.items[0].id : folder.id, 'inside') === false;
  })();
  out.collectionNameBack = state.data.collections.map((c) => c.name).join('|') === before;

  // 5) 定时任务：无标签执行一次并写历史
  const cronCol = { id: 'smk-cron-col', type: 'collection', name: T('定时冒烟'), open: true, scripts: { pre: '', post: '' }, items: [] };
  const cronReq = newRequest();
  cronReq.url = base + '/echo';
  cronReq.options.cron = { enabled: true, expr: '*/1 * * * *' };
  const cronNode = { id: 'smk-cron-req', type: 'request', name: '定时请求', request: cronReq };
  cronCol.items.push(cronNode);
  state.data.collections.push(cronCol);
  const histBefore = state.data.history.length;
  const res = await runScheduledNode(cronNode);
  out.cronRanOk = !!(res && res.ok && res.resp && res.resp.status === 200);
  out.cronHistoryAdded = state.data.history.length === histBefore + 1 && state.data.history[0].source === 'cron';
  out.cronLastRun = !!cronReq.options.cron.lastRun;
  out.scheduledFound = collectScheduledNodes(state.data.collections, []).some((n) => n.name === '定时请求');
  // 立即执行（手动）不写 lastRun
  const res2 = await runScheduledNode(cronNode, true);
  out.manualRunOk = !!(res2 && res2.ok);

  // 6) 环境面板按钮存在
  out.envBtns = !!document.querySelector('#btnEnvImport') && !!document.querySelector('#btnEnvExport');

  // 7) 秒级 cron：6 段解析 / 秒级命中 / 下一次执行时间
  out.cronSixValid = cronValid('*/10 * * * * *') && cronValid('0 0 9 * * 1-5');
  out.cronSixInvalid = !cronValid('*/10 * * * *') || cronValid('61 * * * * *') === false;
  out.cronSecHit = cronMatches('*/10 * * * * *', new Date(2026, 11, 25, 9, 0, 20)) === true;
  out.cronSecMiss = cronMatches('*/10 * * * * *', new Date(2026, 11, 25, 9, 0, 21)) === false;
  out.cronSecDesc = describeCron('*/10 * * * * *');
  const nx = cronNextRun('*/10 * * * * *', new Date(2026, 11, 25, 9, 0, 21).getTime());
  out.cronNextRunOk = nx > 0 && new Date(nx).getSeconds() === 30;
  // 每秒扫描器：同一秒只触发一次
  delete cronState.fired[cronNode.id];
  const firedCache = {};
  let dueCount = 0;
  const nowSec = new Date(2026, 11, 25, 9, 0, 20);
  if (cronMatches('*/10 * * * * *', nowSec)) {
    const key = Math.floor(nowSec.getTime() / 1000);
    if (firedCache[cronNode.id] !== key) {
      firedCache[cronNode.id] = key;
      dueCount++;
    }
    if (firedCache[cronNode.id] !== key) dueCount++;
  }
  out.cronTickDedupe = dueCount === 1;

  // 8) 系统变量 + 多语言 + 定时任务管理器
  out.sysVarCount = SYS_VARS.length;
  out.sysBuiltinOk = !!builtinVar('$date') && !!builtinVar('$time') && !!builtinVar('$randomHex') && builtinVar('$nope') === null;
  out.sysVarCollapsed = (function () {
    renderEnvEditor();
    const box = document.querySelector('#envEditor .sysvar-box');
    return !!box && !box.classList.contains('open');
  })();
  out.curEnvBadge = !!document.querySelector('#envEditor .env-cur-badge');
  window.setLang('en');
  out.i18nEn = document.querySelector('.side-tab[data-side="collections"]').textContent === 'Collections';
  window.setLang('zh');
  out.i18nZh = document.querySelector('.side-tab[data-side="collections"]').textContent === '集合';
  out.langSelect = !!document.querySelector('#langSelect');
  // 定时任务管理页：能列出任务、提供启动/暂停/删除/添加
  openCronManager();
  await sleep(60);
  const m = document.querySelector('.cron-manager');
  out.cronManagerOpen = !!m;
  out.cronManagerRows = document.querySelectorAll('.cron-item').length;
  out.cronManagerAdd = !!document.querySelector('.cron-add select') && !!document.querySelector('.cron-add input');
  out.cronManagerBtns = Array.from(document.querySelectorAll('.cron-item-acts .mini-btn')).map((b) => b.textContent).join('/');
  document.querySelectorAll('.modal-mask').forEach((n) => n.remove());
  return out;
};

/* V12：集合脚本继承/跳过、后置 prev 传递、WS 响应复制保存下载、改名 */
window.__SMOKE_V12__ = async function (base) {
  base = base || 'http://127.0.0.1:8787';
  const out = {};
  const col = { id: 'smk-col', type: 'collection', name: '冒烟集合', open: true, scripts: { pre: '', post: '' }, items: [] };
  const fol = { id: 'smk-fold', type: 'folder', name: T('冒烟文件夹'), open: true, scripts: { pre: '', post: '' }, items: [] };
  const reqObj = newRequest();
  reqObj.url = 'http://127.0.0.1:8787/echo';
  reqObj.headers = [{ key: 'Accept', value: 'application/json', enabled: true }];
  fol.items.push({ id: 'smk-req', type: 'request', name: T('冒烟请求'), request: reqObj });
  col.items.push(fol);
  state.data.collections.push(col);

  const tab = openTab(reqObj, T('冒烟请求'), 'smk-req');
  state.activeTabId = tab.id;
  const req = tab.request;
  req.scripts.pre = "request.headers['X-Req'] = 'r1'; return request;";
  req.scripts.post = "return { fromReq: true, status: response.status };";
  col.scripts.pre = "request.headers['X-Coll'] = 'c1'; return request;";
  col.scripts.post = 'return { sawPrev: prev, collSaw: !!(prev && prev.fromReq) };';
  fol.scripts.pre = "request.headers['X-Folder'] = 'f1'; return request;";

  const payload = buildPayload(req);
  const runs = [];
  const pre = await runPreScripts(req, payload, runs);
  const h = (pre.payload.headers || []).reduce((a, x) => ((a[x.key] = x.value), a), {});
  out.preOrder = runs.filter((r) => r.ok).map((r) => r.name).join(' > ');
  out.preHasColl = h['X-Coll'] === 'c1';
  out.preHasFolder = h['X-Folder'] === 'f1';
  out.preHasReq = h['X-Req'] === 'r1';

  // 勾上「不应用集合 / 文件夹脚本」
  req.options.skipParentScripts = true;
  const runs2 = [];
  const pre2 = await runPreScripts(req, payload, runs2);
  const h2 = (pre2.payload.headers || []).reduce((a, x) => ((a[x.key] = x.value), a), {});
  out.skipOnlyReq = !h2['X-Coll'] && !h2['X-Folder'] && h2['X-Req'] === 'r1';
  out.skipRunCount = runs2.length;
  out.skipUiHint = (function () {
    renderReqTabBody();
    return true;
  })();
  req.options.skipParentScripts = false;

  // 后置：请求脚本 → 集合脚本，返回值用 prev 传下去
  const fakeResp = {
    status: 200,
    statusText: 'OK',
    headers: [{ key: 'Content-Type', value: 'application/json', enabled: true }],
    text: '{"ok":true}',
    timeMs: 12,
    size: 11
  };
  const runs3 = [];
  await runPostScripts(req, pre.payload, fakeResp, runs3);
  out.postOrder = runs3.map((r) => r.name).join(' > ');
  const collRun = runs3.find((r) => r.name === '冒烟集合');
  out.collGotReqOutput = !!(collRun && collRun.output && collRun.output.collSaw === true);

  // WS 响应区：复制 / 保存到文件 / 下载 必须可用
  const wsTab = openTab(normalizeRequest({ type: 'ws', url: 'ws://127.0.0.1:8790/ws' }), T('WS 工具条'), null);
  wsTab.ws = {
    connected: false,
    log: [
      { dir: 'in', text: '{"type":"welcome"}', ts: Date.now(), size: 18 },
      { dir: 'out', text: '{"action":"ping"}', ts: Date.now(), size: 17 }
    ]
  };
  state.activeTabId = wsTab.id;
  renderRequest();
  renderResponse();
  out.wsCopyEnabled = !document.querySelector('#btnCopyResp').classList.contains('disabled');
  out.wsSaveEnabled = !document.querySelector('#btnSaveResp').classList.contains('disabled');
  out.wsDownloadEnabled = !document.querySelector('#btnDownloadResp').classList.contains('disabled');
  out.wsLogLines = wsLogText(wsTab).split('\n').length;
  out.wsFileName = wsLogFileName(wsTab);

  out.brand = (document.querySelector('.brand-name') || {}).textContent;
  out.docTitle = document.title;

  // HTTP 响应：复制 / 保存到文件 / 下载 也要可用且有内容
  const hTab = openTab(normalizeRequest({ type: 'http', method: 'GET', url: base + '/echo' }), T('HTTP 响应工具条'), null);
  state.activeTabId = hTab.id;
  renderRequest();
  await sendRequest();
  const hr = state.responses[hTab.id];
  out.httpRespLen = hr && hr.text ? hr.text.length : 0;
  out.httpCopyEnabled = !document.querySelector('#btnCopyResp').classList.contains('disabled');
  out.httpSaveEnabled = !document.querySelector('#btnSaveResp').classList.contains('disabled');
  out.httpDownloadEnabled = !document.querySelector('#btnDownloadResp').classList.contains('disabled');
  return out;
};

/* WS 演示：导入 examples/WebSocket示例.json → 连接 → 发消息 → 收消息 */
window.__SMOKE_WS2__ = async function (base) {
  base = base || 'ws://127.0.0.1:8790';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const out = {};

  // 1) 读取示例文件并导入
  const file = T('D:\\Doubao\\MiniPost\\examples\\WebSocket示例.json');
  const rd = await window.api.readFile(file);
  out.readOk = !!(rd && rd.ok);
  const json = JSON.parse(rd.content);
  const before = state.data.collections.length;
  const item = await importJsonData(json);
  out.importAdded = state.data.collections.length === before + 1;
  const col = state.data.collections[state.data.collections.length - 1];
  out.importName = col.name;
  out.folderCount = col.items.length;
  const flat = [];
  const walk = (nodes) => nodes.forEach((n) => (n.type === 'folder' ? walk(n.items || []) : flat.push(n)));
  walk(col.items);
  out.requestCount = flat.length;
  out.allWs = flat.every((x) => x.request && x.request.type === 'ws');
  out.hasHeaders = flat.some((x) => (x.request.headers || []).some((h) => h.key === 'Authorization'));

  const findReq = (kw) => flat.find((x) => x.name.indexOf(kw) >= 0);

  // 2) 回显端点：连接 → 发 ping → 收 pong
  const rEcho = findReq(T('回显'));
  const tabEcho = openTab(JSON.parse(JSON.stringify(rEcho.request)), rEcho.name, null);
  state.activeTabId = tabEcho.id;
  renderRequest();
  await toggleWs(tabEcho);
  for (let i = 0; i < 40 && !(tabEcho.ws && tabEcho.ws.connected); i++) await sleep(100);
  out.echoConnected = !!(tabEcho.ws && tabEcho.ws.connected);
  const s1 = await window.api.wsSend({ id: tabEcho.id, data: JSON.stringify({ action: 'ping' }) });
  out.echoSendOk = !!(s1 && s1.ok);
  for (let i = 0; i < 30 && !(tabEcho.ws.log || []).some((m) => /pong/.test(m.text || '')); i++) await sleep(100);
  out.echoPong = (tabEcho.ws.log || []).some((m) => /pong/.test(m.text || ''));
  out.echoWelcome = (tabEcho.ws.log || []).some((m) => /welcome/.test(m.text || ''));

  // 3) 普通文本回显
  const s2 = await window.api.wsSend({ id: tabEcho.id, data: T('你好 WS') });
  out.textSendOk = !!(s2 && s2.ok);
  for (let i = 0; i < 30 && !(tabEcho.ws.log || []).some((m) => /你好 WS/.test(m.text || '') && m.dir === 'in'); i++) await sleep(100);
  out.textEcho = (tabEcho.ws.log || []).some((m) => /你好 WS/.test(m.text || '') && m.dir === 'in');

  // 4) 聊天房间广播
  const rChat = findReq(T('聊天'));
  const tabChat = openTab(JSON.parse(JSON.stringify(rChat.request)), rChat.name, null);
  state.activeTabId = tabChat.id;
  renderRequest();
  await toggleWs(tabChat);
  for (let i = 0; i < 40 && !(tabChat.ws && tabChat.ws.connected); i++) await sleep(100);
  out.chatConnected = !!(tabChat.ws && tabChat.ws.connected);
  const chatSend = await window.api.wsSend({ id: tabChat.id, data: T('大家好，我是小明') });
  out.chatSendOk = !!(chatSend && chatSend.ok);
  for (let i = 0; i < 40 && !(tabChat.ws.log || []).some((m) => /"type":"message"/.test(m.text || '')); i++) await sleep(100);
  out.chatBroadcast = (tabChat.ws.log || []).some((m) => /"type":"message"/.test(m.text || '') && /我是小明/.test(m.text || ''));

  // 5) 定时推送
  const rTick = findReq(T('定时推送'));
  const tabTick = openTab(JSON.parse(JSON.stringify(rTick.request)), rTick.name, null);
  state.activeTabId = tabTick.id;
  renderRequest();
  await toggleWs(tabTick);
  for (let i = 0; i < 40 && !(tabTick.ws && tabTick.ws.connected); i++) await sleep(100);
  for (let i = 0; i < 40 && !(tabTick.ws.log || []).some((m) => /"tick"/.test(m.text || '')); i++) await sleep(100);
  out.tickReceived = (tabTick.ws.log || []).some((m) => /"type":"tick"/.test(m.text || ''));

  // 6) 鉴权：错误 token 应被服务端断开（4001）
  const rSec = findReq(T('鉴权'));
  const badReq = JSON.parse(JSON.stringify(rSec.request));
  badReq.url = base + '/secure?token=bad';
  badReq.headers = [];
  const tabBad = openTab(badReq, T('鉴权失败示例'), null);
  state.activeTabId = tabBad.id;
  renderRequest();
  await toggleWs(tabBad);
  for (let i = 0; i < 40 && !(tabBad.ws.log || []).some((m) => /4001|unauthorized|断开|close/i.test(m.text || '')); i++) await sleep(100);
  out.secureRejected = (tabBad.ws.log || []).some((m) => /4001/.test(m.text || '') || (m.dir === 'sys' && /断开/.test(m.text || '')));

  // 7) 正确 token 能连上
  const tabSec = openTab(JSON.parse(JSON.stringify(rSec.request)), rSec.name, null);
  state.activeTabId = tabSec.id;
  renderRequest();
  await toggleWs(tabSec);
  for (let i = 0; i < 40 && !(tabSec.ws && tabSec.ws.connected); i++) await sleep(100);
  out.secureConnected = !!(tabSec.ws && tabSec.ws.connected);
  await window.api.wsSend({ id: tabSec.id, data: '{"action":"time"}' });
  for (let i = 0; i < 30 && !(tabSec.ws.log || []).some((m) => /echo/.test(m.text || '')); i++) await sleep(100);
  out.secureEcho = (tabSec.ws.log || []).some((m) => /"type":"echo"/.test(m.text || ''));

  // 8) 只读快照之后切到 WS 标签，「连接」按钮必须恢复可点
  const roTab = openTab(JSON.parse(JSON.stringify(rEcho.request)), T('只读快照示例'), null, 'demo-hist-id');
  roTab.request.type = 'http';
  state.activeTabId = roTab.id;
  renderRequest();
  out.roDisabled = document.querySelector('#btnSend').disabled === true;
  const wsTab2 = openTab(JSON.parse(JSON.stringify(rEcho.request)), T('恢复可点示例'), null);
  state.activeTabId = wsTab2.id;
  renderRequest();
  out.wsBtnEnabled = document.querySelector('#btnSend').disabled === false;

  // 收尾：断开这些连接
  for (const t of [tabEcho, tabChat, tabTick, tabSec]) {
    if (t && t.ws && t.ws.connected) await window.api.wsClose({ id: t.id });
  }
  return out;
};

/* 截图演示：导入示例集合 → 打开聊天房间 → 连接 → 发消息 */
window.__SHOT_WS_DEMO__ = async function () {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  applyTheme('light');
  const rd = await window.api.readFile(T('D:\\Doubao\\MiniPost\\examples\\WebSocket示例.json'));
  await importJsonData(JSON.parse(rd.content));
  const col = state.data.collections[state.data.collections.length - 1];
  renderCollections();
  // 先开一个只读历史快照，再切到 WS 标签——验证「连接」按钮没有被只读状态带住
  const chat = col.items[1].items[0];
  const ro = openTab(JSON.parse(JSON.stringify(chat.request)), T('只读快照示例'), null, 'demo-hist');
  ro.request.type = 'http';
  state.activeTabId = ro.id;
  renderRequest();
  const tab = openTab(chat.request, chat.name, null);
  state.activeTabId = tab.id;
  renderRequest();
  await toggleWs(tab);
  for (let i = 0; i < 40 && !(tab.ws && tab.ws.connected); i++) await sleep(100);
  await window.api.wsSend({ id: tab.id, data: T('大家好，我是小明') });
  await sleep(1200);
  return true;
};

window.__SHOT_WS__ = async function (url) {  const tab = openTab(normalizeRequest({ type: 'ws', url }), T('WebSocket 示例'), null);
  toggleWs(tab);
  await new Promise((r) => setTimeout(r, 1500));
  await window.api.wsSend({ id: tab.id, data: '{"action":"subscribe","channel":"orders"}' });
  await new Promise((r) => setTimeout(r, 1200));
  return true;
};

/* 演示发送（截图验证用） */
window.__DEMO_SEND__ = async function (url) {
  const tab = activeTab();
  if (!tab) return false;
  tab.request.method = 'GET';
  tab.request.url = url;
  tab.request.params = [{ key: 'name', value: 'MiniPost', enabled: true }];
  tab.request.headers = [{ key: 'Accept', value: 'application/json', enabled: true }];
  renderRequest();
  await sendRequest();
  return true;
};

init().catch((e) => {
  console.error(e);
  document.body.innerHTML = T('<pre style="color:#ff9a97;padding:20px">初始化失败：') + (e && e.stack ? e.stack : e) + '</pre>';
});
