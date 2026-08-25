const fs = require('fs');
let sc = fs.readFileSync('_scroll_test.js', 'utf8');
sc = sc.replace("ok('首进地标在屏幕右 1/4（翻转后 +）', s.includes('0.5 * STEP + (cv.width / (window.devicePixelRatio || 1)) * 0.25'));",
  "ok('首进地标（tempScale 世界坐标）', s.includes('const halfW = (vwS / 2) / tempScale;'));");
fs.writeFileSync('_scroll_test.js', sc);
console.log('updated');
