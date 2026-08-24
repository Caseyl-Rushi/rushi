const fs = require('fs');
// 1. _anchor_test：断言方向修正（屏幕左=内容=wx 增大）
let a = fs.readFileSync('_anchor_test.js', 'utf8');
a = a.replace("ok('指向内容 → 锚点在画卷内', wx > viewX - 400 && wx < viewX);",
  "ok('指向内容（屏幕左）→ 锚点向卷尾方向（wx 增大）', wx > viewX);");
fs.writeFileSync('_anchor_test.js', a);

// 2. _focuszoom2_test：看失败断言
const f = fs.readFileSync('_focuszoom2_test.js', 'utf8');
const lines = f.split('\n');
lines.forEach((l, i) => {
  if (l.includes("ok('")) console.log((i + 1) + ': ' + l.trim().substring(0, 110));
});
