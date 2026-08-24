const fs = require('fs');
// _lift2_test：点击换算断言更新（统一公式）
let l = fs.readFileSync('_lift2_test.js', 'utf8');
l = l.replace("ok('点击换算纯净（无补偿）', s.includes('const worldPY = viewY + (ey - vh / 2) / visualScale;'));",
  "ok('点击换算走统一公式', s.includes('const worldPY = screenToWorldY(ey);'));");
fs.writeFileSync('_lift2_test.js', l);
console.log('lift2 updated');
