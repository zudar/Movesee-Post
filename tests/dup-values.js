const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'i18n.js');
const s = fs.readFileSync(f, 'utf8');
const i = s.indexOf('const EN');
const j = s.indexOf('const TRI');
const body = s.slice(i, j);
const re = /^ {4}('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")\s*:\s*((?:'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"))/gm;
const map = new Map();
let m;
while ((m = re.exec(body))) {
  if (!map.has(m[1])) map.set(m[1], []);
  map.get(m[1]).push(m[2]);
}
let bad = 0;
for (const [k, vals] of map) {
  if (vals.length > 1) {
    const uniq = [...new Set(vals)];
    if (uniq.length > 1) {
      bad++;
      console.log('DIFF ' + k + ' => ' + uniq.join('  ||  '));
    }
  }
}
console.log('conflicting ' + bad);
