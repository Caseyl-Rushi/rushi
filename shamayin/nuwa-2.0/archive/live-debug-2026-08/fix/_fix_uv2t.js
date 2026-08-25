const fs = require('fs');
let t = fs.readFileSync('_unifyv2_test.js', 'utf8');
t = t.replace("ok('pullAnchor 全场景 + wrap', s.includes('if (!zoomAnchor) return;') && s.includes('房间环视：拉近后回绕到有效范围'));",
  "ok('pullAnchor 全场景 + wrap + viewY clamp', s.includes('if (!zoomAnchor) return;') && s.includes('横向回绕 + 纵向 clamp'));");
t = t.replace("ok('街道 pullAnchor 无 wrap（无限延伸）', s.includes(\"if (sceneMode === 'balcony') {  // 房间环视：拉近后回绕到有效范围\"));",
  "ok('街道 pullAnchor 无 wrap（无限延伸）', s.includes(\"if (sceneMode === 'balcony') {  // 房间：横向回绕 + 纵向 clamp\"));");
fs.writeFileSync('_unifyv2_test.js', t);
console.log('asserts updated');
