const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 2635-2675（settleAnchor 区域）===');
for (let i = 2634; i < 2676; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 130));
