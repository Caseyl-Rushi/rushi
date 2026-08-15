// 房间聚焦 v3：补 viewY clamp（上下边界不再飞出）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// pullAnchor：房间 wrap + viewY clamp
const oldPull = `  function pullAnchor(rate) {
    if (!zoomAnchor) return;
    const pull = rate || 0.2;  // 恒定速度：每帧拉近 20% 剩余距离（均匀平滑，无衰减跳变）
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
    if (sceneMode === 'balcony') {  // 房间环视：拉近后回绕到有效范围（防飞出空白）
      const totalPX = BALCONY_COLS * STEP;
      viewX = ((viewX % totalPX) + totalPX) % totalPX;
    }
  }`;
const newPull = `  function pullAnchor(rate) {
    if (!zoomAnchor) return;
    const pull = rate || 0.2;  // 恒定速度：每帧拉近 20% 剩余距离（均匀平滑，无衰减跳变）
    viewX += (zoomAnchor.x - viewX) * pull;  // 视口拉向指向点世界点（收敛到屏幕中心）
    viewY += (zoomAnchor.y - viewY) * pull;
    if (sceneMode === 'balcony') {  // 房间：横向回绕 + 纵向 clamp（防上下飞出空白）
      const totalPX = BALCONY_COLS * STEP;
      viewX = ((viewX % totalPX) + totalPX) % totalPX;
      const dprB = window.devicePixelRatio || 1;
      const vhB = cv.height / dprB;
      const visHB = vhB / visualScale;
      const gridHB = BALCONY_ROWS * STEP;
      if (gridHB <= visHB) viewY = gridHB / 2;  // 全可见 → 居中
      else viewY = Math.max(visHB / 2, Math.min(gridHB - visHB / 2, viewY));  // 贴边
    }
  }`;
if (s.includes(oldPull)) { s = s.replace(oldPull, newPull); console.log('✅ pullAnchor viewY clamp'); } else { console.log('❌ pullAnchor 未找到'); process.exit(1); }

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('V3 OK');
