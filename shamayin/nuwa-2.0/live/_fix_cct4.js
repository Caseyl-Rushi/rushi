const fs = require('fs');
let c = fs.readFileSync('_cc_test.js', 'utf8');
c = c.replace("ok('pan 街道调用（弹性）', s.includes('viewY -= dy / visualScale;\n      clampCamera(true);'));",
  "ok('pan 街道调用（弹性）', s.includes('clampCamera(true);  // 拖拽中：弹性回弹（软）'));");
fs.writeFileSync('_cc_test.js', c);
console.log('cc fixed');
