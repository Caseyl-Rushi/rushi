const fs = require('fs');
// flip_test：首进公式（halfW*0.25）+ 横向无限
let f = fs.readFileSync('_flip_test.js', 'utf8');
f = f.replace("ok('首进公式（tempScale 世界坐标）', s.includes('const halfW = (vwS / 2) / tempScale;') && s.includes('0.5 * STEP + halfW * 0.3'));",
  "ok('首进公式（tempScale·右 1/4）', s.includes('const halfW = (vwS / 2) / tempScale;') && s.includes('0.5 * STEP + halfW * 0.25'));");
f = f.replace("ok('横向范围 [minX, minX+一屏]（clampCamera）', s.includes('viewX = Math.max(minX, Math.min(minX + halfScreenW * 2, viewX));'));",
  "ok('街道横向无限（仅保地标）', s.includes('viewX = Math.max(minX, viewX);'));");
fs.writeFileSync('_flip_test.js', f);

// scroll_test
let sc = fs.readFileSync('_scroll_test.js', 'utf8');
sc = sc.replace("ok('横向范围 clamp（clampCamera）', s.includes('Math.min(minX + halfScreenW * 2, viewX)'));",
  "ok('街道横向无限（clampCamera）', s.includes('viewX = Math.max(minX, viewX);'));");
fs.writeFileSync('_scroll_test.js', sc);
console.log('tests updated');
