const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// coreQuote 函数
const i = s.indexOf('function coreQuote');
console.log('=== coreQuote ===');
console.log(s.substring(i, i + 1200));
// spawnNPC 的 quote 赋值
const j = s.indexOf('function spawnNPC');
console.log('\n=== spawnNPC ===');
console.log(s.substring(j, j + 1500));
