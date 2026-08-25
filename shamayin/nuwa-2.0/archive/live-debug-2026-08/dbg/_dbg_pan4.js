const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// pan 完整（街道分支）
const i = s.indexOf('pan: function');
const seg = s.substring(i, i + 700);
console.log(seg);
// startInertia 函数
const k = s.indexOf('function startInertia');
console.log('--- startInertia ---');
console.log(s.substring(k, k + 350));
