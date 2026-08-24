const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 阵元 grid.expand 266-275 ===');
for (let i = 265; i < 276; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 160));
console.log('\n=== 浮光 grid.expand 响应 1375-1395 ===');
for (let i = 1374; i < 1396; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 160));
