const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'app.js');
let s = fs.readFileSync(f, 'utf8');

const START = '/* 统一的脚本设置弹窗';
const END = '/* 集合 / 文件夹级脚本 */';
const a = s.indexOf(START);
const b = s.indexOf(END, a);
if (a < 0 || b < 0) throw new Error('marker not found ' + a + ' ' + b);

const NEW = `/* 统一的脚本设置弹窗：请求前 / 请求后 两个 tab，每个 tab 内再分「脚本」「命令行」两个 tab */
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
      ? 'python "D:\\\\Doubao\\\\MiniPost\\\\examples\\\\python-scripts\\\\request_pre.py" {reqDataFile}'
      : 'python "D:\\\\Doubao\\\\MiniPost\\\\examples\\\\python-scripts\\\\request_post.py" {resDataFile}' });
    cta.value = vals[p === 'pre' ? 'preCmd' : 'postCmd'] || '';
    cta.style.minHeight = '90px';
    attachVarHelpersArea(cta);
    const cfill = el('button', { class: 'mini-btn', text: T('填入示例') });
    cfill.addEventListener('click', () => {
      cta.value = p === 'pre'
        ? 'python "D:\\\\Doubao\\\\MiniPost\\\\examples\\\\python-scripts\\\\request_pre.py" {reqDataFile}'
        : 'python "D:\\\\Doubao\\\\MiniPost\\\\examples\\\\python-scripts\\\\request_post.py" {resDataFile}';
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

`;

s = s.slice(0, a) + NEW + s.slice(b);
fs.writeFileSync(f, s, 'utf8');
console.log('ok');
