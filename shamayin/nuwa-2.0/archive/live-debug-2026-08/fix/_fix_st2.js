const fs = require('fs');
let t = fs.readFileSync('_smooth_test.js', 'utf8');
t = t.replace("ok('仅放大设锚', s.includes(\"(dir > 0 && sceneMode === 'street' && ax !== null\"));",
  "ok('仅放大设锚（全场景）', s.includes(\"zoomAnchor = (dir > 0 && ax !== null\"));");
t = t.replace("ok('缩小不聚焦（dir<=0 不设锚）', s.includes(\"zoomAnchor = (dir > 0\"));",
  "ok('缩小不聚焦（dir<=0 不设锚）', s.includes(\"zoomAnchor = (dir > 0\"));");
fs.writeFileSync('_smooth_test.js', t);
console.log('assert updated');
