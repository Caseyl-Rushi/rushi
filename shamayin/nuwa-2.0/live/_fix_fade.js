const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const oldText = `      // 边缘渐隐：格子中心离屏幕边缘越近越透明（消除整格进出跳变）
      const edgeDistX = Math.min(x, vw - x);
      const edgeDistY = Math.min(y, vh - y);
      const edgeDist = Math.min(edgeDistX, edgeDistY);
      const fade = Math.max(0, Math.min(1, edgeDist / sSTEP));  // 一个格距内渐变`;
const newText = `      // 边缘渐隐：格子中心离屏幕边缘越近越透明（消除整格进出跳变）
      // 2026-08-13 试调：渐隐距离 1 格 → 0.5 格（划走感更轻，Casey 看效果）
      const edgeDistX = Math.min(x, vw - x);
      const edgeDistY = Math.min(y, vh - y);
      const edgeDist = Math.min(edgeDistX, edgeDistY);
      const fade = Math.max(0, Math.min(1, edgeDist / (sSTEP * 0.5)));  // 半个格距内渐变`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('渐隐 0.5 格 OK');
} else {
  console.log('NOT FOUND');
}
