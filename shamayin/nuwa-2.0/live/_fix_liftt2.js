const fs = require('fs');
let l = fs.readFileSync('_lift_test.js', 'utf8');
l = l.replace("ok('街道中心行 0（0.5STEP）', s.includes('const centerY = 0.5 * STEP;'));",
  "ok('街道全可见 → 世界中心 0（20 格对称）', s.includes('if (worldH <= visH) viewY = 0;'));");
fs.writeFileSync('_lift_test.js', l);
console.log('lift fixed');
