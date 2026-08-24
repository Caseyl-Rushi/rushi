const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 2745-2760 ===');
for (let i = 2744; i < 2761; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 150));
