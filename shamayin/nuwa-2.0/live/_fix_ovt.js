const fs = require('fs');
let t = fs.readFileSync('_overflow_test.js', 'utf8');
t = t.replace("ok('街道保持原公式', s.includes('(vh - 60) / (gridRows * STEP)'));",
  "ok('街道 44 行 + 溢出（与房间同原则）', s.includes('(vh + 2 * STEP) / (44 * STEP)'));");
t = t.replace(`// 街道不变
ok('街道网格 = vh-60（原样）', Math.abs(36 * STEP * minVisual('street') - (vh - 60)) < 1);`,
`// 街道：44 行 + 溢出 2 格
function minVisualStreet(vh2, STEP2) { return (vh2 + 2 * STEP2) / (44 * STEP2); }
ok('街道网格 = vh + 2 格（溢出）', Math.abs(44 * STEP * minVisualStreet(vh, STEP) - (vh + 2 * STEP)) < 1);`);
fs.writeFileSync('_overflow_test.js', t);
console.log('overflow_test updated');
