// 房间统一聚焦缩放 v2：去门面吸附 + 全场景聚焦 + 房间 wrap 修正（防飞出）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 去门面吸附 ──
step('去吸附',
  `    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心匀速移动
    // 门面吸附：只在缩放过程中缓慢辅助——拖拽可以轻易克服，不会困住
    if (sceneMode === 'balcony') {
      const colWidth = BALCONY_COLS / 4;
      const wallIdx = Math.floor(viewX / (colWidth * STEP));
      if (wallIdx === 0 || wallIdx === 2) {
        const wallCenterX = (wallIdx * colWidth + colWidth / 2) * STEP;
        const wallCenterY = (BALCONY_ROWS / 2) * STEP;
        const pull = Math.abs(diff) * 0.5;  // 缩放速度越快吸力越强，停止时吸力为 0
        viewX += (wallCenterX - viewX) * Math.min(pull, 0.08);  // 封顶 8%/帧
        viewY += (wallCenterY - viewY) * Math.min(pull, 0.08);
      }
    }
    render();
    scaleAnimId = requestAnimationFrame(smoothZoom);`,
  `    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心匀速移动
    render();
    scaleAnimId = requestAnimationFrame(smoothZoom);`);

// ── 2. zoomAt：全场景设锚 + 房间 wrap 锚点 ──
step('zoomAt.unify',
  `      zoomAnchor = (dir > 0 && sceneMode === 'street' && ax !== null && ax !== undefined)
        ? { x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }
        : null;`,
  `      zoomAnchor = (dir > 0 && ax !== null && ax !== undefined) ? (() => {
        let wx = viewX + (ax - vw2 / 2) / visualScale;
        const wy = viewY + (ay - vh2 / 2) / visualScale;
        if (sceneMode === 'balcony') {  // 房间环视：锚点回绕到有效范围（防拉出世界）
          const totalPX = BALCONY_COLS * STEP;
          wx = ((wx % totalPX) + totalPX) % totalPX;
        }
        return { x: wx, y: wy };
      })() : null;`);

// ── 3. pullAnchor：全场景 + 房间 wrap ──
step('pull.unify',
  `  function pullAnchor(rate) {
    if (!zoomAnchor || sceneMode !== 'street') return;
    const pull = rate || 0.2;  // 恒定速度：每帧拉近 20% 剩余距离（均匀平滑，无衰减跳变）
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
  }`,
  `  function pullAnchor(rate) {
    if (!zoomAnchor) return;
    const pull = rate || 0.2;  // 恒定速度：每帧拉近 20% 剩余距离（均匀平滑，无衰减跳变）
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
    if (sceneMode === 'balcony') {  // 房间环视：拉近后回绕到有效范围（防飞出空白）
      const totalPX = BALCONY_COLS * STEP;
      viewX = ((viewX % totalPX) + totalPX) % totalPX;
    }
  }`);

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
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
done.forEach(d => console.log(d));
console.log('UNIFY v2 OK (' + done.length + ')');
