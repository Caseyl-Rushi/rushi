const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// zoomAt：去掉 street 条件（房间也聚焦放大）
const oldZoomAt = `      zoomAnchor = (dir > 0 && sceneMode === 'street' && ax !== null && ax !== undefined)
        ? { x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }
        : null;`;
const newZoomAt = `      zoomAnchor = (dir > 0 && ax !== null && ax !== undefined)
        ? { x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }
        : null;`;
if (s.includes(oldZoomAt)) { s = s.replace(oldZoomAt, newZoomAt); console.log('✅ zoomAt 全场景聚焦'); } else { console.log('❌ zoomAt 未找到'); process.exit(1); }

// pullAnchor：去掉 street 守卫
const oldPull = `  function pullAnchor(rate) {
    if (!zoomAnchor || sceneMode !== 'street') return;`;
const newPull = `  function pullAnchor(rate) {
    if (!zoomAnchor) return;`;
if (s.includes(oldPull)) { s = s.replace(oldPull, newPull); console.log('✅ pullAnchor 全场景'); } else { console.log('❌ pullAnchor 未找到'); process.exit(1); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('UNIFY2 OK');
