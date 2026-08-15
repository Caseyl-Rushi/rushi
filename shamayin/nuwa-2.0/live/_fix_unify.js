// 房间统一聚焦缩放：去掉门面吸附 + 聚焦逻辑覆盖全场景
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 去掉门面吸附块（房间缩放不再吸附墙面中心——统一用聚焦逻辑）──
step('去吸附',
  `    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心匀速移动
    // 门面吸附：只在缩放过程中缓慢辅助——拖拽可以轻易克服，不会困住
    if (sceneMode === 'balcony') {
      const colWidth = BALCONY_COLS / 4;
      const wallIdx = Math.floor(viewX / (colWidth * STEP));
      if (wallIdx === 0 || wallIdx === 2) {
        const wallCenterX = (wallIdx * colWidth + wallCenterX) * STEP;
        const wallCenterY = (BALCONY_ROWS / 2) * STEP;
        const pull = Math.abs(diff) * 0.5;  // 缩放速度越快吸力越强，停止时吸力为 0
        viewX += (wallCenterX - viewX) * Math.min(pull, 0.08);  // 封顶 8%/帧
        viewY += (wallCenterY - viewY) * Math.min(pull, 0.08);
      }
    }
    render();`,
  `    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心匀速移动
    render();`);

for (const st of steps) {
  if (s.includes(st.oldText)) {
    s = s.replace(st.oldText, st.newText);
    done.push('✅ ' + st.name);
  } else {
    console.log('❌ FAIL: ' + st.name);
    const idx = s.indexOf(st.oldText.substring(0, 50));
    console.log('   prefix at:', idx);
    process.exit(1);
  }
}

// ── 2. zoomAt：去掉 street 条件（房间也聚焦放大）──
const oldZoomAt = `      zoomAnchor = (dir > 0 && sceneMode === 'street' && ax !== null && ax !== undefined)
        ? { x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }
        : null;`;
const newZoomAt = `      zoomAnchor = (dir > 0 && ax !== null && ax !== undefined)
        ? { x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }
        : null;`;
if (s.includes(oldZoomAt)) { s = s.replace(oldZoomAt, newZoomAt); console.log('✅ zoomAt 全场景聚焦'); } else { console.log('❌ zoomAt 未找到'); process.exit(1); }

// ── 3. pullAnchor：去掉 street 守卫（房间也拉近）──
const oldPull = `  function pullAnchor(rate) {
    if (!zoomAnchor || sceneMode !== 'street') return;`;
const newPull = `  function pullAnchor(rate) {
    if (!zoomAnchor) return;`;
if (s.includes(oldPull)) { s = s.replace(oldPull, newPull); console.log('✅ pullAnchor 全场景'); } else { console.log('❌ pullAnchor 未找到'); process.exit(1); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('UNIFY OK');
