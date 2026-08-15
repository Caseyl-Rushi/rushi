const fs = require('fs');
let f = fs.readFileSync('_flip_test.js', 'utf8');
f = f.replace("ok('首进公式（tempScale·右 1/4）', s.includes('const halfW = (vwS / 2) / tempScale;') && s.includes('0.5 * STEP + halfW * 0.25'));",
  "ok('首进公式（tempScale·地标居中）', s.includes('const halfW = (vwS / 2) / tempScale;') && s.includes('0.5 * STEP + halfW * 0.0'));");
f = f.replace("ok('街道横向无限（仅保地标）', s.includes('viewX = Math.max(minX, viewX);'));",
  "ok('街道横向完全自由', !s.includes('viewX = Math.max(minX, viewX);'));");
fs.writeFileSync('_flip_test.js', f);

let sc = fs.readFileSync('_scroll_test.js', 'utf8');
sc = sc.replace("ok('街道横向无限（clampCamera）', s.includes('viewX = Math.max(minX, viewX);'));",
  "ok('街道横向完全自由（clampCamera 无横向约束）', !s.includes('viewX = Math.max(minX, viewX);'));");
fs.writeFileSync('_scroll_test.js', sc);
console.log('updated');
