const fs = require('fs');
let v = fs.readFileSync('_camv2_test.js', 'utf8');
// 查看实际断言文本
const lines = v.split('\n');
lines.forEach((x, i) => {
  if (x.includes('街道中心行 0') || x.includes('街道全可见')) console.log((i + 1) + ': ' + JSON.stringify(x));
});
