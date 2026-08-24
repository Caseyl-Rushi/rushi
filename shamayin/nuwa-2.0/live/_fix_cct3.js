const fs = require('fs');
let c = fs.readFileSync('_cc_test.js', 'utf8');
c = c.replace("ok('clampCamera 定义', s.includes('function clampCamera()'));",
  "ok('clampCamera 定义（elastic 参数）', s.includes('function clampCamera(elastic) {'));");
c = c.replace("ok('pan 街道调用', (s.match(/clampCamera\\(\\);/g) || []).length >= 3);",
  "ok('pan 街道调用（弹性）', s.includes('viewY -= dy / visualScale;\n      clampCamera(true);'));");
fs.writeFileSync('_cc_test.js', c);
console.log('cc fixed');
