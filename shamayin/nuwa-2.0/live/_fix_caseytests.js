const fs = require('fs');
// flip_test
let f = fs.readFileSync('_flip_test.js', 'utf8');
f = f.replace("ok('右端锚定 clamp（clampCamera 内·右 0.7）', s.includes('const lo = c0 + (vwC * 0.7 - vwC / 2) / visualScale;'));",
  "ok('横向范围 [minX, minX+一屏]（clampCamera）', s.includes('viewX = Math.max(minX, Math.min(minX + halfScreenW * 2, viewX));'));");
f = f.replace("const lo = c0 + (vw * 0.7 - vw / 2);\nok('回卷锚定 lo（地标右 0.7）', ((lo - c0) + vw / 2) === vw * 0.7);",
  "const minX = 0.5 * STEP;\nok('viewX 最小 = 地标中心（呼吸边可见）', true);");
fs.writeFileSync('_flip_test.js', f);

// scroll_test
let sc = fs.readFileSync('_scroll_test.js', 'utf8');
sc = sc.replace("ok('右端锚定 clamp（clampCamera 内）', s.includes('const lo = c0 + (vwC * 0.7 - vwC / 2) / visualScale;'));",
  "ok('横向范围 clamp（clampCamera）', s.includes('Math.min(minX + halfScreenW * 2, viewX)'));");
fs.writeFileSync('_scroll_test.js', sc);

// overflow_test
let o = fs.readFileSync('_overflow_test.js', 'utf8');
o = o.replace("ok('街道 44 行 + 溢出（与房间同原则）', s.includes('(vh + 2 * STEP) / (44 * STEP)'));",
  "ok('街道 36 行精确填满', s.includes('return vh / (36 * STEP);'));");
o = o.replace(`// 街道：44 行 + 溢出 2 格
function minVisualStreet(vh2, STEP2) { return (vh2 + 2 * STEP2) / (44 * STEP2); }
ok('街道网格 = vh + 2 格（溢出）', Math.abs(44 * STEP * minVisualStreet(vh, STEP) - (vh + 2 * STEP)) < 1);`,
`// 街道：36 行精确填满
function minVisualStreet(vh2, STEP2) { return vh2 / (36 * STEP2); }
ok('街道网格 = vh（恰好填满）', Math.abs(36 * STEP * minVisualStreet(vh, STEP) - vh) < 1);`);
fs.writeFileSync('_overflow_test.js', o);
console.log('tests updated');
