const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', 'renderer', 'app.js');
const lines = fs.readFileSync(f, 'utf8').split('\n');
const startIdx = lines.findIndex((l) => l.startsWith('function editNodeScript(node, phase) {'));
if (startIdx < 0) throw new Error('start not found');
// 往上找最近的一行注释/空行起点
let from = startIdx;
if (lines[from - 1] && lines[from - 1].startsWith('/*')) from = from - 1;
const endIdx = lines.findIndex((l, i) => i > startIdx && l.startsWith('function duplicateItem(item, parent) {'));
if (endIdx < 0) throw new Error('end not found');
lines.splice(from, endIdx - from);
fs.writeFileSync(f, lines.join('\n'), 'utf8');
console.log('removed lines ' + (from + 1) + '..' + endIdx);
