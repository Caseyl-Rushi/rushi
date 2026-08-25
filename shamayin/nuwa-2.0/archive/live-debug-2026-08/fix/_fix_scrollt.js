const fs = require('fs');
let t = fs.readFileSync('_scroll_test.js', 'utf8');
t = t.replace("ok('首进地标在屏幕右 1/4', s.includes('0.5 * STEP - (cv.width / (window.devicePixelRatio || 1)) * 0.25'));",
  "ok('首进地标在屏幕右 1/4（翻转后 +）', s.includes('0.5 * STEP + (cv.width / (window.devicePixelRatio || 1)) * 0.25'));");
t = t.replace("ok('右端 clamp', s.includes('const rightLimit = -3 * STEP + (vw / (2 * visualScale));'));",
  "ok('右端 clamp（翻转后下限）', s.includes('const rightLimit = -4 * STEP + (vw / (2 * visualScale));') && s.includes('if (viewX < rightLimit)'));");
fs.writeFileSync('_scroll_test.js', t);
console.log('scroll_test updated');
