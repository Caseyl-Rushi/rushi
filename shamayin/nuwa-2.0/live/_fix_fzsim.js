const fs = require('fs');
let f = fs.readFileSync('_focuszoom_test.js', 'utf8');
const oldSim = `function simFrames() {
  const vw = 940, vh = 700;
  let viewX = 500, viewY = 350;
  let visualScale = 1, currentScale = 1, targetScale = 1.5;
  const anchor = { x: 700, y: 450 };  // 指向点（右下）
  const trace = [];
  for (let f = 0; f < 40; f++) {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) { currentScale = targetScale; break; }
    currentScale += diff * 0.25;
    const wx = viewX + (anchor.x - vw / 2) / visualScale;
    const wy = viewY + (anchor.y - vh / 2) / visualScale;
    const pull = Math.min(0.3, Math.abs(targetScale - currentScale) * 0.6 + 0.06);
    viewX += (wx - viewX) * pull;
    viewY += (wy - viewY) * pull;
    visualScale = currentScale;
    trace.push({ f, viewX, viewY });
  }
  return { trace, viewX, viewY };
}`;
const newSim = `function simFrames() {
  const vw = 940, vh = 700;
  let viewX = 500, viewY = 350;
  let visualScale = 1, currentScale = 1, targetScale = 1.5;
  // 锚点：缩放开始时固定计算一次（指向点世界坐标）
  const zoomAnchor = { x: viewX + (700 - vw / 2) / visualScale, y: viewY + (450 - vh / 2) / visualScale };
  const trace = [];
  for (let f = 0; f < 40; f++) {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) { currentScale = targetScale; break; }
    currentScale += diff * 0.25;
    const pull = 0.15;  // 恒定柔和（与 pullAnchor 一致）
    viewX += (zoomAnchor.x - viewX) * pull;
    viewY += (zoomAnchor.y - viewY) * pull;
    visualScale = currentScale;
    trace.push({ f, viewX, viewY });
  }
  return { trace, viewX, viewY };
}`;
f = f.replace(oldSim, newSim);
fs.writeFileSync('_focuszoom_test.js', f);
console.log('sim fixed');
