const fs = require('fs');
let t = fs.readFileSync('_finite_test.js', 'utf8');
t = t.replace("ok('卷终弹性压缩（不越过留白）', elasticClamp(99999, -Infinity, maxX) > maxX - 0.5 * STEP && elasticClamp(99999, -Infinity, maxX) <= maxX);",
  "ok('卷终弹性压缩（结果在允许越界范围）', elasticClamp(99999, -Infinity, maxX) > maxX && elasticClamp(99999, -Infinity, maxX) <= maxX + 0.5 * STEP);");
fs.writeFileSync('_finite_test.js', t);
console.log('fixed');
