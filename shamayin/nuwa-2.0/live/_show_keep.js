const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 2915-2935 ===');
for (let i = 2914; i < 2936; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 150));
