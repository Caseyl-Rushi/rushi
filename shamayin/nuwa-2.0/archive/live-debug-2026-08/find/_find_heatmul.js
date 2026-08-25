const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// 找 heat 的乘除操作（污染源）
const lines = s.split('\n');
lines.forEach((l, i) => {
  if ((l.includes('heat') && (l.includes('*') || l.includes('/'))) || l.includes('heat *') || l.includes('heat /') || l.includes('*= 0.') || l.includes('heat = heat')) {
    console.log((i + 1) + ': ' + l.trim().substring(0, 140));
  }
});
// adjustHeat 实现
const i2 = s.indexOf('adjustHeat(delta');
if (i2 > 0) console.log('\n=== adjustHeat ===\n' + s.substring(i2 - 100, i2 + 600));
