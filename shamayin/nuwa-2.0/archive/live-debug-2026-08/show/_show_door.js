const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 2365-2395（阳台门框上下文）===');
for (let i = 2364; i < 2396; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 140));
