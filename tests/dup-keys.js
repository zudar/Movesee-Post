const fs = require('fs');
const s = fs.readFileSync(require('path').join(__dirname, '..', 'renderer', 'i18n.js'), 'utf8');
const i = s.indexOf('const EN');
const j = s.indexOf('const TRI');
const body = s.slice(i, j);
const re = /^ {4}('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")\s*:/gm;
const keys = [];
let m;
while ((m = re.exec(body))) keys.push(m[1]);
const seen = new Map();
const dups = [];
keys.forEach((k, idx) => {
  if (seen.has(k)) dups.push(k + ' @' + seen.get(k) + '/' + idx);
  else seen.set(k, idx);
});
console.log('keys ' + keys.length + ' dups ' + dups.length);
dups.forEach((d) => console.log('  ' + d));
