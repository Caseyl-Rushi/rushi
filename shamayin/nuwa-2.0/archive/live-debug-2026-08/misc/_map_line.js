const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const m = s.match(/<script>([\s\S]*?)<\/script>/);
const scriptStart = s.indexOf('<script>');
const scriptLines = m[1].split('\n');
// script 内行 → 文件行
const fileLine = 2754 + scriptStart === 0 ? 0 : s.substring(0, scriptStart).split('\n').length;
console.log('script 起始文件行 ≈', fileLine);
const target = fileLine + 2754 - 1;
console.log('报错对应文件行 ≈', target);
const lines = s.split('\n');
for (let i = target - 4; i < target + 3; i++) console.log((i + 1) + ': ' + (lines[i] || '').substring(0, 150));
