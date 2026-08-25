const fs = require('fs');
// 1. _center20_test：断言修正（阳台 centerY 保留是正常的——只查街道）
let c = fs.readFileSync('_center20_test.js', 'utf8');
c = c.replace("ok('行 0 中心不再用于全可见', !s.includes('if (worldH <= visH) viewY = centerY;'));",
  "ok('街道全可见用世界中心（阳台保留 centerY 正常）', s.includes('if (worldH <= visH) viewY = 0;') && s.includes('const centerY = 11.5 * STEP;'));");
fs.writeFileSync('_center20_test.js', c);

// 2. _camv2_test：街道全可见断言
let v = fs.readFileSync('_camv2_test.js', 'utf8');
v = v.replace("ok('街道全可见 → 居中（0.5STEP）', Math.abs(y3 - 0.5 * STEP) < 1);",
  "ok('街道全可见 → 世界中心 0（20格对称）', Math.abs(y3 - 0) < 1);");
fs.writeFileSync('_camv2_test.js', v);

// 3. _lift_test：看失败断言
const l = fs.readFileSync('_lift_test.js', 'utf8');
const lines = l.split('\n');
lines.forEach((x, i) => {
  if (x.includes("ok('")) console.log((i + 1) + ': ' + x.trim().substring(0, 100));
});
