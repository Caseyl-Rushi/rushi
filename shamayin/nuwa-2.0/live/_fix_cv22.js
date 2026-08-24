const fs = require('fs');
let v = fs.readFileSync('_camv2_test.js', 'utf8');
v = v.replace("ok('街道中心行 0（0.5STEP）', s.includes('const centerY = 0.5 * STEP;'));",
  "ok('街道全可见 → 世界中心 0', s.includes('if (worldH <= visH) viewY = 0;'));");
// 35 行断言：y3 模拟值检查——模拟函数里街道全可见分支还是 centerY=0.5STEP？看模拟代码
const i = v.indexOf('function clampStreetY');
if (i > 0) {
  console.log('模拟函数:', v.substring(i, i + 400));
}
fs.writeFileSync('_camv2_test.js', v);
console.log('updated');
