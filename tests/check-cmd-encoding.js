/* 验证命令行脚本执行的中文编码：脚本内含中文 + 输出中文 + 触发 PowerShell 报错 */
const { execFile } = require('child_process');

const cmd = "Write-Output '中文输出测试：成功'; Write-Output (Get-Date -Format 'yyyy-MM-dd'); 不存在的命令zzz";
const pre =
  "$ProgressPreference='SilentlyContinue'; " +
  'try { [Console]::OutputEncoding=[Text.Encoding]::UTF8; $OutputEncoding=[Text.Encoding]::UTF8 } catch {}; ';
const args = ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(pre + cmd, 'utf16le').toString('base64')];

const decodeOut = (buf) => {
  if (buf == null) return '';
  if (!Buffer.isBuffer(buf)) return String(buf);
  const utf8 = buf.toString('utf8');
  if (utf8.indexOf('\uFFFD') < 0) return utf8;
  try { return new TextDecoder('gbk').decode(buf); } catch (e) { return utf8; }
};

execFile('powershell.exe', args, { encoding: 'buffer', windowsHide: true }, (err, stdout, stderr) => {
  console.log('OK=' + !err);
  console.log('STDOUT>>\n' + decodeOut(stdout));
  const st = decodeOut(stderr); let clean = st; if (st.indexOf('#< CLIXML') >= 0) { const parts = []; const re = /<S S="Error">([\s\S]*?)<\/S>/g; let m; while ((m = re.exec(st))) parts.push(m[1]); clean = parts.join('').replace(/_x([0-9A-Fa-f]{4})_/g, (a,b)=>String.fromCharCode(parseInt(b,16))).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&').trim(); } console.log('STDERR>>\n' + clean);
});

