const fs = require('fs');
const p = 'renderer/app.js';
let s = fs.readFileSync(p, 'utf8');

const startMark = 'function openShareModal() {';
const endMark = '/* 导入分享数据';
const i = s.indexOf(startMark);
const j = s.indexOf(endMark);
if (i < 0 || j < 0 || j < i) throw new Error('marker not found');

const NEW = `function openShareModal() {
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

`;

s = s.slice(0, i) + NEW + s.slice(j);
fs.writeFileSync(p, s, 'utf8');
console.log('openShareModal rewritten; file', s.length);
