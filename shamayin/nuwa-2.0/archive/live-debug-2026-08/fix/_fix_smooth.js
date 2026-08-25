const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. zoomAt：仅放大聚焦（缩小 = 屏幕中心缩放，画面不动）＋打断旧动画 ──
step('zoomAt.dir',
  `      targetScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetScale * (dir > 0 ? 1.5 : 1 / 1.5)));
      // 记录指向点下的世界点（固定目标）：缩放期间视口被拉向它，收敛到屏幕中心
      zoomAnchor = (sceneMode === 'street' && ax !== null && ax !== undefined)
        ? { x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }
        : null;
      if (!scaleAnimId) smoothZoom();
    },`,
  `      targetScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetScale * (dir > 0 ? 1.5 : 1 / 1.5)));
      // 仅放大聚焦（缩小 = 屏幕中心缩放，画面不动——退远看全景不需要跟手）
      zoomAnchor = (dir > 0 && sceneMode === 'street' && ax !== null && ax !== undefined)
        ? { x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }
        : null;
      if (scaleAnimId) { cancelAnimationFrame(scaleAnimId); scaleAnimId = null; }  // 新操作打断旧动画
      smoothZoom();
    },`);

// ── 2. smoothZoom：均匀 pull + 到位后归位续拉（不 snap）──
step('smooth.settle',
  `  function smoothZoom() {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) {
      currentScale = targetScale;
      if (zoomAnchor) { viewX = zoomAnchor.x; viewY = zoomAnchor.y; zoomAnchor = null; }  // 完成帧精确归位：指向点内容在屏幕中心
      scaleAnimId = null;
      checkSceneSwitch();
      render();  // 最后一帧用到达目标后的 scale 重绘，覆盖层检测在此触发
      return;
    }
    currentScale += diff * 0.25;  // 每帧移动 25% 剩余距离
    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心平滑移动
    render();
    scaleAnimId = requestAnimationFrame(smoothZoom);
  }`,
  `  function smoothZoom() {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) {
      currentScale = targetScale;
      scaleAnimId = null;
      if (zoomAnchor) { settleAnchor(); return; }  // 缩放到位 → 平滑归位（不 snap）
      checkSceneSwitch();
      render();
      return;
    }
    currentScale += diff * 0.25;  // 每帧移动 25% 剩余距离
    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心匀速移动
    render();
    scaleAnimId = requestAnimationFrame(smoothZoom);
  }
  // 归位续拉：缩放动画结束后，视口继续平滑滑向指向点（收敛到中心，无跳变）
  function settleAnchor() {
    if (!zoomAnchor) { checkSceneSwitch(); render(); return; }
    pullAnchor(0.3);  // 归位阶段拉近更快，几帧内收敛
    const dx = Math.abs(zoomAnchor.x - viewX), dy = Math.abs(zoomAnchor.y - viewY);
    if (dx < 1 && dy < 1) { zoomAnchor = null; checkSceneSwitch(); render(); return; }
    render();
    scaleAnimId = requestAnimationFrame(settleAnchor);
  }`);

// ── 3. pullAnchor：均匀速度（无衰减）──
step('pull.steady',
  `  function pullAnchor() {
    if (!zoomAnchor || sceneMode !== 'street') return;
    const pull = Math.min(0.3, Math.abs(targetScale - currentScale) * 0.6 + 0.06);  // 与缩放速度同步
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
  }`,
  `  function pullAnchor(rate) {
    if (!zoomAnchor || sceneMode !== 'street') return;
    const pull = rate || 0.2;  // 恒定速度：每帧拉近 20% 剩余距离（均匀平滑，无衰减跳变）
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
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
console.log('SMOOTH FOCUS OK (' + done.length + ')');
