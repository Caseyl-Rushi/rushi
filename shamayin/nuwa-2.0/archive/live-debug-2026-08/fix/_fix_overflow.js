// 呼吸边宁可溢出不能留白：房间最小缩放基准 = 网格 = 视口 + 2 格（上下各溢 1 格）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

const oldText = `    const gridRows = sceneMode === 'street' ? 36 : 24;  // 阳台 24 行（含呼吸边）
    const minVisual = Math.max(0.15, (vh - 60) / (gridRows * STEP));`;
const newText = `    const gridRows = sceneMode === 'street' ? 36 : 24;  // 阳台 24 行（含呼吸边）
    // 呼吸边宁可溢出不能留白：房间最小缩放 = 网格高度 ≥ 视口 + 2 格（上下各溢出 1 格），
    // 贴图期画面才能牢牢锁在屏幕内；溢出部分由暗色呼吸边承接，无白边
    const minVisual = Math.max(0.15, sceneMode === 'balcony'
      ? (vh + 2 * STEP) / (24 * STEP)
      : (vh - 60) / (gridRows * STEP));`;
if (s.includes(oldText)) {
  s = s.replace(oldText, newText);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('呼吸边溢出基准 OK');
} else {
  console.log('NOT FOUND');
}
