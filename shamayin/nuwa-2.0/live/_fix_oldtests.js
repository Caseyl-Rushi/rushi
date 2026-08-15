const fs = require('fs');
// zoomat_test：更新为当前行为
let t = fs.readFileSync('_zoomat_test.js', 'utf8');
t = t.replace("ok('applyZoomAnchor 定义', s.includes('function applyZoomAnchor()'));",
  "ok('pullAnchor 定义（原 applyZoomAnchor）', s.includes('function pullAnchor(rate)'));");
t = t.replace("ok('完成时清锚', s.includes('if (zoomAnchor) { applyZoomAnchor(); zoomAnchor = null; }'));",
  "ok('缩放到位走 settle 归位', s.includes('if (zoomAnchor) { settleAnchor(); return; }'));");
fs.writeFileSync('_zoomat_test.js', t);

// focuszoom2_test：更新为当前行为（全场景聚焦·仅放大）
let f = fs.readFileSync('_focuszoom2_test.js', 'utf8');
f = f.replace("ok('仅街道设锚', s.includes(\"sceneMode === 'street' && ax !== null\"));",
  "ok('仅放大设锚（全场景）', s.includes(\"zoomAnchor = (dir > 0 && ax !== null\"));");
f = f.replace("ok('房间不锚定', s.includes(\"if (!zoomAnchor || sceneMode !== 'street') return;\"));",
  "ok('pullAnchor 无守卫（全场景）', s.includes('if (!zoomAnchor) return;'));");
fs.writeFileSync('_focuszoom2_test.js', f);
console.log('updated');
