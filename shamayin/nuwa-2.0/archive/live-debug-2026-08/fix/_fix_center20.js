// 修复 19 格问题：街道全可见时视口中心 = 世界中心 0（行 0 中心 0.5STEP 上偏 0.5 格）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `      // 街道：行 -10~9（20 行），中心行 = 0（中心 Y = 0.5×STEP）
      const centerY = 0.5 * STEP;
      const worldH = STREET_ROWS * STEP;
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = centerY;
      else {`;
const new1 = `      // 街道：行 -10~9（20 行）
      // 全可见时视口中心 = 世界中心 0（行 0 中心 0.5×STEP 会整体上偏 0.5 格——顶部内容格被裁、底部露 edge，数出 19 格）
      const worldH = STREET_ROWS * STEP;
      const visH = vhC / visualScale;
      if (worldH <= visH) viewY = 0;
      else {`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('世界中心 OK');
