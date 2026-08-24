const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 渲染快速裁剪：视口外一格直接跳过（省渐隐计算——卡顿优化）
const old1 = `      const sSTEP = STEP * visualScale;   // 屏幕上的格距
      const sCELL = CELL * visualScale;   // 屏幕上的格宽
      // 边缘渐隐：格子中心离屏幕边缘越近越透明（消除整格进出跳变）`;
const new1 = `      const sSTEP = STEP * visualScale;   // 屏幕上的格距
      const sCELL = CELL * visualScale;   // 屏幕上的格宽
      // 视口快速裁剪：屏幕外一格以上直接跳过（省渐隐计算——卡顿优化）
      if (x < -sSTEP || x > vw + sSTEP || y < -sSTEP || y > vh + sSTEP) return;
      // 边缘渐隐：格子中心离屏幕边缘越近越透明（消除整格进出跳变）`;
if (!s.includes(old1)) { console.log('FAIL 裁剪'); process.exit(1); }
s = s.replace(old1, new1);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('渲染裁剪 OK');
