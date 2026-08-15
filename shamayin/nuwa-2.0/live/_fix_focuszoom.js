// 聚焦式缩放（修正版）：缩放同时把指向点内容平滑移到屏幕中心·仅街道
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. 状态 ──
step('state',
  `  let scaleAnimId = null; // 动画帧 ID`,
  `  let scaleAnimId = null; // 动画帧 ID
  let zoomAnchor = null;   // 缩放焦点（屏幕坐标，仅街道）——缩放时该点内容被拉向屏幕中心`);

// ── 2. zoom 保持 + zoomAt（仅街道设锚）──
step('zoomAt',
  `  zoom: function(dir) {
      if (overlayMode === 'interior') {
        overlayScale *= (dir > 0 ? 1.2 : 1/1.2);
        if (overlayScale < 0.5) { overlayMode = null; overlayCells = []; }
        else if (overlayScale > 2) overlayScale = 2;
        render(); return;
      }
      targetScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetScale * (dir > 0 ? 1.5 : 1 / 1.5)));
      if (!scaleAnimId) smoothZoom();
    },`,
  `  zoom: function(dir) { this.zoomAt(dir, null, null); },
    // 聚焦式缩放（高德式）：缩放的同时，指向点下的内容被平滑拉向屏幕中心
    // 仅街道生效；房间传 null → 屏幕中心缩放（原行为，不破坏房间视觉）
    zoomAt: function(dir, ax, ay) {
      if (overlayMode === 'interior') {
        overlayScale *= (dir > 0 ? 1.2 : 1/1.2);
        if (overlayScale < 0.5) { overlayMode = null; overlayCells = []; }
        else if (overlayScale > 2) overlayScale = 2;
        render(); return;
      }
      targetScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetScale * (dir > 0 ? 1.5 : 1 / 1.5)));
      zoomAnchor = (sceneMode === 'street' && ax !== null && ax !== undefined) ? { x: ax, y: ay } : null;
      if (!scaleAnimId) smoothZoom();
    },`);

// ── 3. smoothZoom：每帧/完成帧聚焦拉近 ──
step('smooth',
  `  function smoothZoom() {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) {
      currentScale = targetScale;
      scaleAnimId = null;
      checkSceneSwitch();
      render();  // 最后一帧用到达目标后的 scale 重绘，覆盖层检测在此触发
      return;
    }
    currentScale += diff * 0.25;  // 每帧移动 25% 剩余距离`,
  `  function smoothZoom() {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) {
      currentScale = targetScale;
      if (zoomAnchor) { pullAnchor(); zoomAnchor = null; }
      scaleAnimId = null;
      checkSceneSwitch();
      render();  // 最后一帧用到达目标后的 scale 重绘，覆盖层检测在此触发
      return;
    }
    currentScale += diff * 0.25;  // 每帧移动 25% 剩余距离
    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心平滑移动`);

// ── 4. pullAnchor（增量拉近，无突变）──
step('pull',
  `  // 平滑缩放（闭包函数，非导出）——每帧插值 currentScale 逼近 targetScale`,
  `  // 聚焦拉近：指向点下的世界点每帧向屏幕中心移动（增量式，无跳变）
  // 缩放速度越快拉得越快；缩放结束动画自然收敛到中心
  function pullAnchor() {
    if (!zoomAnchor || sceneMode !== 'street') return;
    const dpr = window.devicePixelRatio || 1;
    const vw2 = cv.width / dpr, vh2 = cv.height / dpr;
    const wx = viewX + (zoomAnchor.x - vw2 / 2) / visualScale;  // 指向点下的世界点
    const wy = viewY + (zoomAnchor.y - vh2 / 2) / visualScale;
    const pull = Math.min(0.3, Math.abs(targetScale - currentScale) * 0.6 + 0.06);  // 与缩放速度同步
    viewX += (wx - viewX) * pull;
    viewY += (wy - viewY) * pull;
  }

  // 平滑缩放（闭包函数，非导出）——每帧插值 currentScale 逼近 targetScale`);

// ── 5. wheel / pinch 传锚 ──
step('wheel',
  `    cv.addEventListener('wheel', e => {
      e.preventDefault();
      FG.zoom(e.deltaY < 0 ? 1 : -1);
    }, { passive: false });`,
  `    cv.addEventListener('wheel', e => {
      e.preventDefault();
      const rect = cv.getBoundingClientRect();
      FG.zoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });`);

step('pinch',
  ` if(e.touches.length===2){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pinchStart&&Math.abs(d-pinchStart)>10){FG.zoom(d>pinchStart?1:-1);pinchStart=d;}e.preventDefault();} `,
  ` if(e.touches.length===2){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pinchStart&&Math.abs(d-pinchStart)>10){const rc=cv.getBoundingClientRect();const mx=(e.touches[0].clientX+e.touches[1].clientX)/2-rc.left;const my=(e.touches[0].clientY+e.touches[1].clientY)/2-rc.top;FG.zoomAt(d>pinchStart?1:-1,mx,my);pinchStart=d;}e.preventDefault();} `);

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
console.log('FOCUS ZOOM OK (' + done.length + ')');
