const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// BR 加载逻辑（localStorage → playerData）
const i = s.indexOf('function load');
console.log(s.substring(i, i + 900));
// adjustHeat 定义
const j = s.indexOf('adjustHeat');
console.log('\n=== adjustHeat ===');
console.log(s.substring(j - 200, j + 700));
