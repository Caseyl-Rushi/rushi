const fs = require('fs');
let t = fs.readFileSync('_scroll_test.js', 'utf8');
t = t.replace("ok('右端 clamp（翻转后下限）', s.includes('const rightLimit = -4 * STEP + (vw / (2 * visualScale));') && s.includes('if (viewX < rightLimit)'));",
  "ok('地标锚定 clamp（右 0.6~0.9）', s.includes('const lo = c0 + (vw * 0.6 - vw / 2) / visualScale;'));");
fs.writeFileSync('_scroll_test.js', t);
console.log('scroll_test updated');
