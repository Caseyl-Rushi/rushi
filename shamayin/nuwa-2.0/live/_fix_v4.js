const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
// render 每帧：房间 viewY clamp（缩小后不越界，防上下留白）
const oldText = `    // 街道呼吸边锁：视口中心永远落在街道带+呼吸边内（36 行 + 上下各 4 行 = 40 行）`;
// 检查街道锁是否存在（984bb1a 后被回退？）
const hasStreetLock = s.includes('const sGridH = 40 * STEP');
console.log('街道锁存在:', hasStreetLock);

const anchor = `    // 房间 viewY 每帧 clamp（缩放/缩小后任何路径不越界——防上下留白飞出）
    if (sceneMode === 'balcony') {
      const dprB = window.devicePixelRatio || 1;
      const vhB = cv.height / dprB;
      const visHB = vhB / visualScale;
      const gridHB = BALCONY_ROWS * STEP;
      if (gridHB <= visHB) viewY = gridHB / 2;  // 全可见 → 居中
      else viewY = Math.max(visHB / 2, Math.min(gridHB - visHB / 2, viewY));  // 贴边
    }
`;

// 插到 render 的清屏前（balcony 背景色块前）
const bgAnchor = `    if (sceneMode === 'balcony') {
      ctx.fillStyle = '#f5f0e8'; ctx.fillRect(0, 0, vw, vh);`;
if (s.includes(bgAnchor)) {
  s = s.replace(bgAnchor, anchor + bgAnchor);
  fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
  console.log('render 房间 viewY clamp OK');
} else {
  console.log('NOT FOUND');
}
