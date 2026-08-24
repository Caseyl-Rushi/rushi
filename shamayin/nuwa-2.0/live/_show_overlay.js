const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 1870-1895（覆盖层触发与渲染）===');
for (let i = 1869; i < 1896; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 150));
console.log('\n=== 2815-2825（退出覆盖层？）===');
for (let i = 2814; i < 2826; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 150));
