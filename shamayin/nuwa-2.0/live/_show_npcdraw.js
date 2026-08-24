const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const lines = s.split('\n');
console.log('=== 1845-1865（NPC 渲染处）===');
for (let i = 1844; i < 1866; i++) console.log((i + 1) + ': ' + lines[i].substring(0, 150));
