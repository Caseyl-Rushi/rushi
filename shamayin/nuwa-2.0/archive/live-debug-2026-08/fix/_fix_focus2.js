const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. zoomAt：记录指向点世界点（不是屏幕坐标——避免每帧重算自指漂移）
const oldZoomAt = `      zoomAnchor = (sceneMode === 'street' && ax !== null && ax !== undefined) ? { x: ax, y: ay } : null;`;
const newZoomAt = `      // 记录指向点下的世界点（固定目标）：缩放期间视口被拉向它，收敛到屏幕中心
      zoomAnchor = (sceneMode === 'street' && ax !== null && ax !== undefined)
        ? { x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }
        : null;`;
if (s.includes(oldZoomAt)) { s = s.replace(oldZoomAt, newZoomAt); console.log('✅ zoomAt 存世界点'); } else { console.log('❌ zoomAt 未找到'); process.exit(1); }

// 2. zoomAt 内需要 vw2/vh2（计算锚点世界点用）
const oldAt = `      targetScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetScale * (dir > 0 ? 1.5 : 1 / 1.5)));
      // 记录指向点下的世界点（固定目标）：缩放期间视口被拉向它，收敛到屏幕中心`;
const newAt = `      const dprA = window.devicePixelRatio || 1;
      const vw2 = cv.width / dprA, vh2 = cv.height / dprA;
      targetScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, targetScale * (dir > 0 ? 1.5 : 1 / 1.5)));
      // 记录指向点下的世界点（固定目标）：缩放期间视口被拉向它，收敛到屏幕中心`;
if (s.includes(oldAt)) { s = s.replace(oldAt, newAt); console.log('✅ vw2 注入'); } else { console.log('❌ vw2 未找到'); process.exit(1); }

// 3. pullAnchor：直接拉向固定世界点（收敛到中心）
const oldPull = `  function pullAnchor() {
    if (!zoomAnchor || sceneMode !== 'street') return;
    const dpr = window.devicePixelRatio || 1;
    const vw2 = cv.width / dpr, vh2 = cv.height / dpr;
    const wx = viewX + (zoomAnchor.x - vw2 / 2) / visualScale;  // 指向点下的世界点
    const wy = viewY + (zoomAnchor.y - vh2 / 2) / visualScale;
    const pull = Math.min(0.3, Math.abs(targetScale - currentScale) * 0.6 + 0.06);  // 与缩放速度同步
    viewX += (wx - viewX) * pull;
    viewY += (wy - viewY) * pull;
  }`;
const newPull = `  function pullAnchor() {
    if (!zoomAnchor || sceneMode !== 'street') return;
    const pull = Math.min(0.3, Math.abs(targetScale - currentScale) * 0.6 + 0.06);  // 与缩放速度同步
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
  }`;
if (s.includes(oldPull)) { s = s.replace(oldPull, newPull); console.log('✅ pullAnchor 收敛'); } else { console.log('❌ pull 未找到'); process.exit(1); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('FOCUS FIX OK');
