const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 存档加载
const i = s.indexOf('loadGameData');
console.log('=== loadGameData ===');
console.log(s.substring(i, i + 800));
const j = s.indexOf('rushi_data');
console.log('\n=== rushi_data 读取 ===');
console.log(s.substring(j - 100, j + 300));
