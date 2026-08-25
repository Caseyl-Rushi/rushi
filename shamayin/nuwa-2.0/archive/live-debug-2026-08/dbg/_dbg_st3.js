const fs = require('fs');
let t = fs.readFileSync('_smooth_test.js', 'utf8');
t = t.replace("ok('仅放大设锚（全场景）', s.includes(\"zoomAnchor = (dir > 0 && ax !== null\"));",
  "ok('仅放大设锚（全场景）', s.includes(\"zoomAnchor = (dir > 0 && ax !== null\"));");
fs.writeFileSync('_smooth_test.js', t);
// 查看实际断言文本
console.log(t.split('\n').filter(l => l.includes('仅放大设锚')));
