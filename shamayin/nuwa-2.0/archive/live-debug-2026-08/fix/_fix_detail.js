const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. detail 降级标记（sCELL 定义后）
const old1 = `      const sSTEP = STEP * visualScale;   // 屏幕上的格距
      const sCELL = CELL * visualScale;   // 屏幕上的格宽
      // 视口快速裁剪：屏幕外一格以上直接跳过（省渐隐计算——卡顿优化）`;
const new1 = `      const sSTEP = STEP * visualScale;   // 屏幕上的格距
      const sCELL = CELL * visualScale;   // 屏幕上的格宽
      const detail = sCELL >= 40 ? 1 : 0;  // 细节降级：小格子（全景/缩小）不画装饰——性能关键（全景 2000+ 格 × 装饰 = 卡顿）
      // 视口快速裁剪：屏幕外一格以上直接跳过（省渐隐计算——卡顿优化）`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 2. road 纹理降级
const old2 = `      if (t === 'road' || t === 'crossroad') {
        const rw = sCELL * 0.5, rh = rw * 0.04;
        ctx.fillStyle = 'rgba(180,160,120,0.15)';`;
const new2 = `      if ((t === 'road' || t === 'crossroad') && detail >= 1) {  // 降级：小格子不画纹理
        const rw = sCELL * 0.5, rh = rw * 0.04;
        ctx.fillStyle = 'rgba(180,160,120,0.15)';`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

// 3. 窗户降级
const old3 = `      // 建筑的窗格：2×2 小方格（暗示立面，傍晚亮灯=暖黄色）
      if (t === 'building' || t === 'shop' || t === 'teahouse') {`;
const new3 = `      // 建筑的窗格：2×2 小方格（暗示立面，傍晚亮灯=暖黄色）——降级：小格子不画
      if ((t === 'building' || t === 'shop' || t === 'teahouse') && detail >= 1) {`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('细节降级 OK');
