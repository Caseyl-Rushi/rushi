const fs = require('fs');
let v = fs.readFileSync('_camv2_test.js', 'utf8');
const oldSim = `function clampStreetY(viewY, vh, scale, STEP) {
  const centerY = 0.5 * STEP;
  const worldH = 36 * STEP;
  const visH = vh / scale;
  if (worldH <= visH) return centerY;
  const minY = (-18 * STEP) + 0.5 * STEP + visH / 2;
  const maxY = (17 * STEP) + 0.5 * STEP - visH / 2;
  return Math.max(minY, Math.min(maxY, viewY));
}`;
const newSim = `function clampStreetY(viewY, vh, scale, STEP) {
  const worldH = 20 * STEP;
  const visH = vh / scale;
  if (worldH <= visH) return 0;  // 全可见：世界中心（20 格完全对称）
  const minY = (-20 / 2 * STEP) + 0.5 * STEP + visH / 2;
  const maxY = (20 / 2 - 1) * STEP + 0.5 * STEP - visH / 2;
  return Math.max(minY, Math.min(maxY, viewY));
}`;
if (v.includes(oldSim)) {
  v = v.replace(oldSim, newSim);
  fs.writeFileSync('_camv2_test.js', v);
  console.log('模拟更新 OK');
} else {
  console.log('未匹配');
}
