const fs = require('fs');
let t = fs.readFileSync('_overflow_test.js', 'utf8');
t = t.replace("ok('房间 minVisual = (vh + 2*STEP)/(24*STEP)', s.includes('(vh + 2 * STEP) / (24 * STEP)'));",
  "ok('房间 minVisual 三态（全覆盖 max）', s.includes('Math.max((vw + 2 * STEP) / worldW, (vh + 2 * STEP) / worldH)'));");
fs.writeFileSync('_overflow_test.js', t);
console.log('updated');
