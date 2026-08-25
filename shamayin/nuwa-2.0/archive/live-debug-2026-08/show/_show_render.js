const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 渲染主段 1555-1620 ===');
for (let i = 1554; i < 1620; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 130));
