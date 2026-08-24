const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const done = [];

// 7. clampCamera 街道
const old7 = `      // 街道：行 -18~17，中心行 = 0（中心 Y = 0.5×STEP）
      const centerY = 0.5 * STEP;
      const worldH = 36 * STEP;
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = centerY;
      else {
        const minY = (-18 * STEP) + 0.5 * STEP + visH / 2;
        const maxY = (17 * STEP) + 0.5 * STEP - visH / 2;`;
const new7 = `      // 街道：行 -10~9（20 行），中心行 = 0（中心 Y = 0.5×STEP）
      const centerY = 0.5 * STEP;
      const worldH = STREET_ROWS * STEP;
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = centerY;
      else {
        const minY = (-STREET_ROWS / 2 * STEP) + 0.5 * STEP + visH / 2;
        const maxY = (STREET_ROWS / 2 - 1) * STEP + 0.5 * STEP - visH / 2;`;
if (!s.includes(old7)) { console.log('FAIL 7'); process.exit(1); }
s = s.replace(old7, new7); done.push('clampCamera');

// 8. 种子信物 row
const old8 = `      const row = ((seedBase * 11) % 36) - 18;`;
const new8 = `      const row = ((seedBase * 11) % STREET_ROWS) - STREET_ROWS / 2;`;
if (!s.includes(old8)) { console.log('FAIL 8'); process.exit(1); }
s = s.replace(old8, new8); done.push('种子信物');

// 9. 兜底地形 fbTerrainFor
const old9 = `    if (row < -18 || row >= 18) return 'edge';           // 上下呼吸边`;
const new9 = `    if (row < -STREET_ROWS / 2 || row >= STREET_ROWS / 2) return 'edge';  // 上下呼吸边`;
if (!s.includes(old9)) { console.log('FAIL 9'); process.exit(1); }
s = s.replace(old9, new9); done.push('fbTerrainFor');

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('补跑 OK: ' + done.join(', '));
