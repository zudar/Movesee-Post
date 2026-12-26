const fs = require('fs');
const p = 'renderer/i18n.js';
let s = fs.readFileSync(p, 'utf8');

const OLD1 = '勾选要分享的内容，生成一条链接；对方在「导入」里粘贴这条链接即可导入（不需要服务器，链接自带全部数据）。';
const NEW1 = '勾选要分享的内容（可以只选集合里的某几个请求、环境里的某几个变量），生成一条链接；对方在「导入」里粘贴这条链接即可导入（不需要服务器，链接自带全部数据）。';
const OLD2 = '含 {0} 个集合、{1} 个环境变量，链接长度 {2} 字符。';
const NEW2 = '含 {0} 个集合（{1} 条请求）、{2} 个环境（{3} 个变量），链接长度 {4} 字符。';

// EN 词条
s = s.replace(
  `    '${OLD1}':\n      'Tick what to share and generate a link. Anyone can paste that link into Import — no server needed, the link carries all the data.',`,
  `    '${NEW1}':\n      'Tick what to share — even a few requests inside a collection, or a few variables inside an environment — then generate a link. Anyone can paste that link into Import; no server needed, the link carries all the data.',`
);
s = s.replace(
  `    '${OLD2}': '{0} collections, {1} environments, link length {2} characters.',`,
  `    '${NEW2}': '{0} collections ({1} requests), {2} environments ({3} variables), link length {4} characters.',`
);

// TRI 行（整行替换）
const lines = s.split('\n');
const tri1Old = lines.findIndex((l) => l.trim().startsWith(`['${OLD1}'`));
const tri2Old = lines.findIndex((l) => l.trim().startsWith(`['${OLD2}'`));
if (tri1Old < 0 || tri2Old < 0) throw new Error('TRI rows not found ' + tri1Old + '/' + tri2Old);

lines[tri1Old] = `    ['${NEW1}', '共有する内容にチェックしてリンクを生成します。コレクション内の一部のリクエスト、環境内の一部の変数だけを選ぶこともできます。相手は「インポート」に貼り付けるだけで取り込めます（サーバー不要、リンクにデータが入っています）。', 'Cochez ce à partager — même quelques requêtes dans une collection ou quelques variables dans un environnement — puis générez un lien. Il suffit de le coller dans « Importer » : aucun serveur, le lien contient les données.', 'Auswählen – auch nur einzelne Anfragen einer Sammlung oder einzelne Variablen einer Umgebung – und Link erzeugen. Der Link wird einfach in „Importieren“ eingefügt: kein Server nötig, er enthält die Daten.'],`;
lines[tri2Old] = `    ['${NEW2}', '{0} コレクション（{1} リクエスト）、{2} 環境（{3} 変数）、リンク長 {4} 文字。', '{0} collections ({1} requêtes), {2} environnements ({3} variables), longueur {4} caractères.', '{0} Sammlungen ({1} Anfragen), {2} Umgebungen ({3} Variablen), Länge {4} Zeichen.'],`;

s = lines.join('\n');

// 缺失词条：未命名请求
if (!s.includes("'未命名请求':")) {
  s = s.replace(
    "    '（共享）': ' (shared)',",
    "    '（共享）': ' (shared)',\n    '未命名请求': 'Untitled request',"
  );
  s = s.replace(
    "    ['（共享）', '（共有）', ' (partagé)', ' (geteilt)'],",
    "    ['（共享）', '（共有）', ' (partagé)', ' (geteilt)'],\n    ['未命名请求', '無題のリクエスト', 'Requête sans titre', 'Unbenannte Anfrage'],"
  );
}

fs.writeFileSync(p, s, 'utf8');
console.log('i18n updated, has new1:', s.includes(NEW1), 'has new2:', s.includes(NEW2), 'has 未命名请求:', s.includes("'未命名请求'"));
