const fs = require('fs');
const p = 'renderer/app.js';
let s = fs.readFileSync(p, 'utf8');

const startMark = 'function buildShareData(sel) {';
const endMark = '/* 导入分享数据';
const i = s.indexOf(startMark);
const j = s.indexOf(endMark);
if (i < 0 || j < 0 || j < i) throw new Error('marker not found i=' + i + ' j=' + j);

const NEW = `function shareAllRequestIds(node, acc) {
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

  const colWrap = el('div', { class: 'share-list' });
  if (!cols.length) colWrap.appendChild(el('div', { class: 'share-empty', text: T('还没有集合') }));

  cols.forEach((col) => {
    const cb = el('input', { type: 'checkbox' });
    cb.checked = true;
    const total = countRequests(col);
    const countEl = el('span', { class: 'share-count', text: '' });
    const node = { col, cb, countEl, items: [], unit: T('条请求') };
    colNodes.push(node);
    colWrap.appendChild(
      el(
        'label',
        { class: 'share-row share-parent' },
        cb,
        el('span', { class: 'share-name', text: col.name || T('未命名') }),
        countEl
      )
    );

    const kids = el('div', { class: 'share-children' });
    const walk = (items, depth) => {
      (items || []).forEach((it) => {
        if (!it) return;
        if (it.type === 'request') {
          const rcb = el('input', { type: 'checkbox' });
          rcb.checked = true;
          kids.appendChild(
            el(
              'label',
              { class: 'share-row share-sub', style: 'padding-left:' + (16 + depth * 14) + 'px' },
              rcb,
              el('span', { class: 'share-name', text: it.name || T('未命名请求') }),
              el('span', { class: 'share-count', text: (it.request && it.request.method) || 'GET' })
            )
          );
          node.items.push({ id: it.id, cb: rcb });
          rcb.addEventListener('change', () => shareTriSync(node));
        } else {
          kids.appendChild(
            el(
              'div',
              { class: 'share-folder', style: 'padding-left:' + (14 + depth * 14) + 'px' },
              el('span', { text: it.name || T('未命名') })
            )
          );
          walk(it.items, depth + 1);
        }
      });
    };
    walk(col.items, 0);
    colWrap.appendChild(kids);
    cb.addEventListener('change', () => {
      node.items.forEach((x) => (x.cb.checked = cb.checked));
      shareTriSync(node);
    });
    shareTriSync(node);
    if (!total) cb.checked = false;
    node.allIdle = total === 0;
  });

  const envWrap = el('div', { class: 'share-list' });
  if (!envs.length) envWrap.appendChild(el('div', { class: 'share-empty', text: T('还没有环境变量') }));

  envs.forEach((env) => {
    const cb = el('input', { type: 'checkbox' });
    cb.checked = true;
    const countEl = el('span', { class: 'share-count', text: '' });
    const node = { env, cb, countEl, items: [], unit: T('个变量') };
    envNodes.push(node);
    envWrap.appendChild(
      el(
        'label',
        { class: 'share-row share-parent' },
        cb,
        el('span', { class: 'share-name', text: env.name || T('未命名环境') }),
        countEl
      )
    );

    const kids = el('div', { class: 'share-children' });
    (env.variables || []).forEach((v) => {
      const vcb = el('input', { type: 'checkbox' });
      vcb.checked = true;
      kids.appendChild(
        el(
          'label',
          { class: 'share-row share-sub', style: 'padding-left:16px' },
          vcb,
          el('span', { class: 'share-name mono', text: v.key }),
          el('span', { class: 'share-count', text: String(v.value == null ? '' : v.value).slice(0, 24) })
        )
      );
      node.items.push({ key: v.key, cb: vcb });
      vcb.addEventListener('change', () => shareTriSync(node));
    });
    envWrap.appendChild(kids);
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
    el('div', { class: 'share-head' }, el('span', { text: T('集合') }), el('span', { class: 'share-head-actions' }, setAllBtn, setNoneBtn)),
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

`;

s = s.slice(0, i) + NEW + s.slice(j);
fs.writeFileSync(p, s, 'utf8');
console.log('replaced', NEW.length, 'chars; file now', s.length);
