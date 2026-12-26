const fs=require('fs');
const app=fs.readFileSync('renderer/app.js','utf8');
const i18n=fs.readFileSync('renderer/i18n.js','utf8');
const html=fs.readFileSync('renderer/index.html','utf8');
// 字典里已有的中文键
const keys=new Set();
for(const m of i18n.matchAll(/^\s*'([^']*[\u4e00-\u9fa5][^']*)':/gm)) keys.add(m[1]);
// app.js / index.html 里的中文字符串字面量
const lits=new Set();
for(const m of app.matchAll(/'([^'\\\n]*[\u4e00-\u9fa5][^'\\\n]*)'/g)) lits.add(m[1]);
for(const m of html.matchAll(/"([^"\n]*[\u4e00-\u9fa5][^"\n]*)"/g)) lits.add(m[1]);
for(const m of html.matchAll(/>([^<>\n]*[\u4e00-\u9fa5][^<>\n]*)</g)) lits.add(m[1].trim());
const missing=[...lits].filter(s=>!keys.has(s) && !keys.has(s.trim()));
console.log('literals',lits.size,'keys',keys.size,'missing',missing.length);
fs.writeFileSync('tests/missing-zh.txt', missing.join('\n'),'utf8');
console.log(missing.slice(0,40).join(' | '));
