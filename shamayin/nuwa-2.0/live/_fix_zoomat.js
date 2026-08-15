// 萤火巷锚点缩放（高德式）：缩放中心 = 鼠标/捏合位置
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const steps = [];
const done = [];
function step(name, oldText, newText) {
  steps.push({ name, oldText, newText });
}

// ── 1. FG 状态：zoomAnchor ──
step('anchor.state',
  `  let scaleAnimId = null; // 动画帧 ID`,
  `  let scaleAnimId = null; // 动画帧 ID
  let zoomAnchor = null;   // 缩放锚点（屏幕坐标）；null = 屏幕中心缩放（房间保持原行为）`);

// ── 2. zoom 改造 + zoomAt ──
step('zoom.at',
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
    // 锚点缩放（高德式）：缩放围绕屏幕坐标 (ax, ay) 进行——该点的内容钉住不动
    // 仅街道生效；房间传 null 锚 → 屏幕中心缩放（原行为）
    zoomAt: function(dir, ax, ay) {
      if (overlayMode === 'interior') {
        overlayScale *= (dir > 0 ? 1.2 : 1/1.2);
        if (overlayScale < 0.5) { overlayMode = null; overlayCells = []; }
        else if (overlayScale > 2) overlayScale = 2;
        render(); return;
      }
      targetScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetScale * (dir > 0 ? 1.5 : 1 / 1.5)));
      zoomAnchor = (ax !== null && ax !== undefined) ? { x: ax, y: ay } : null;
      if (!scaleAnimId) smoothZoom();
    },`);

// ── 3. smoothZoom：每帧锚定 ──
step('smooth.anchor',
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
      if (zoomAnchor) { applyZoomAnchor(); zoomAnchor = null; }
      scaleAnimId = null;
      checkSceneSwitch();
      render();  // 最后一帧用到达目标后的 scale 重绘，覆盖层检测在此触发
      return;
    }
    currentScale += diff * 0.25;  // 每帧移动 25% 剩余距离
    if (zoomAnchor) applyZoomAnchor();  // 锚点跟随：操作点下的内容钉住不动`);

// ── 4. applyZoomAnchor 函数（smoothZoom 前）──
step('anchor.fn',
  `  // 平滑缩放（闭包函数，非导出）——每帧插值 currentScale 逼近 targetScale`,
  `  // 锚点跟随：缩放前后，锚点屏幕坐标下的世界点保持同一屏幕位置（高德式）
  function applyZoomAnchor() {
    if (!zoomAnchor) return;
    const dpr = window.devicePixelRatio || 1;
    const vw2 = cv.width / dpr, vh2 = cv.height / dpr;
    const minV = Math.max(0.15, (vh2 - 60) / (36 * STEP));  // 街道 minVisual
    const vsNew = Math.max(currentScale, minV);
    // 缩放前锚点下的世界点（visualScale 是上一帧渲染值 ≈ 缩放前）
    const wx = viewX + (zoomAnchor.x - vw2 / 2) / visualScale;
    const wy = viewY + (zoomAnchor.y - vh2 / 2) / visualScale;
    viewX = wx - (zoomAnchor.x - vw2 / 2) / vsNew;
    viewY = wy - (zoomAnchor.y - vh2 / 2) / vsNew;
  }

  // 平滑缩放（闭包函数，非导出）——每帧插值 currentScale 逼近 targetScale`);

// ── 5. FG 导出 zoomAt ──
step('export.zoomAt',
  `    pan: function(dx, dy) {`,
  `    zoomAt,
    pan: function(dx, dy) {`);

// ── 6. wheel：传鼠标位置 ──
step('wheel.anchor',
  `    cv.addEventListener('wheel', e => {
      e.preventDefault();
      FG.zoom(e.deltaY < 0 ? 1 : -1);
    }, { passive: false });`,
  `    cv.addEventListener('wheel', e => {
      e.preventDefault();
      const rect = cv.getBoundingClientRect();
      FG.zoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - rect.left, e.clientY - rect.top);
    }, { passive: false });`);

// ── 7. pinch：两指中点 ──
step('pinch.anchor',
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
console.log('ZOOMAT OK (' + done.length + ')');
