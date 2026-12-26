const fs = require('fs');
const f = require('path').join(__dirname, '..', 'renderer', 'i18n.js');
let s = fs.readFileSync(f, 'utf8');
const pairs = [
  ['shown in a dialog.', 'shown in a dialog. '],
  ['recorded in history.', 'recorded in history. '],
  ['to the collection post-response script.', 'to the collection post-response script. ']
];
let bad = [];
for (const [a, b] of pairs) {
  if (s.split(a).length - 1 !== 1) bad.push('expect 1: ' + a);
  s = s.replace(a, b);
}
if (bad.length) { console.log('FAILED ' + bad.join('|')); process.exit(1); }
fs.writeFileSync(f, s, 'utf8');
console.log('OK');
