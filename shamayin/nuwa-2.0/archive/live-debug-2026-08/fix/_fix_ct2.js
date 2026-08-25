const fs = require('fs');
// flip_test：首进公式更新
let f = fs.readFileSync('_flip_test.js', 'utf8');
f = f.replace("ok('首进公式翻转（+vw*0.25）', s.includes('0.5 * STEP + (cv.width / (window.devicePixelRatio || 1)) * 0.25'));",
  "ok('首进公式（tempScale 世界坐标）', s.includes('const halfW = (vwS / 2) / tempScale;') && s.includes('0.5 * STEP + halfW * 0.3'));");
f = f.replace(`ok('首进地标在屏幕右 1/4（翻转后 +）', s.includes('0.5 * STEP + (cv.width / (window.devicePixelRatio || 1)) * 0.25'));`,
  `ok('首进地标在屏幕右 ~2/3', s.includes('0.5 * STEP + halfW * 0.3'));`);
fs.writeFileSync('_flip_test.js', f);

// overflow_test：房间 minVisual 断言更新
let o = fs.readFileSync('_overflow_test.js', 'utf8');
o = o.replace("ok('房间 minVisual 三态（全覆盖 max）', s.includes('Math.max((vw + 2 * STEP) / worldW, (vh + 2 * STEP) / worldH)'));",
  "ok('房间 minVisual 精确全覆盖', s.includes('return Math.max(vw / worldW, vh / worldH);'));");
fs.writeFileSync('_overflow_test.js', o);
console.log('updated');
