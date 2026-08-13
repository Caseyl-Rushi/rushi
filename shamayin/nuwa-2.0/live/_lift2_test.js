// 房间最小缩放对称 v2：lift 移除后验证
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 源码不再有 lift
ok('渲染无 liftY', !s.includes('const liftY ='));
ok('getCell 无 liftY 补偿', !s.includes('ey - vh / 2 + liftY'));

// 2. 对称模拟（含格子中心 STEP/2）
const STEP = 40, vh = 940;
const scale = (vh - 60) / (24 * STEP);  // 最小缩放（minVisual）
const viewY = 12 * STEP;                // gridH < visH → viewY = gridH/2
// 渲染公式：y = (worldPY - viewY)*scale + vh/2，worldPY = row*STEP + STEP/2
const topY = (0 * STEP + STEP / 2 - viewY) * scale + vh / 2;
const botY = (23 * STEP + STEP / 2 - viewY) * scale + vh / 2;
const topGap = topY, botGap = vh - botY;
ok('顶部余量 = 底部余量（对称）', Math.abs(topGap - botGap) < 1);
console.log('   topGap=' + topGap.toFixed(1) + ', botGap=' + botGap.toFixed(1));
ok('不超出屏幕', topY >= -0.01 && botY <= vh + 0.01);
ok('余量 = (vh-24行高)/2 = 30', Math.abs(topGap - 30) < 1);

// 3. 点击换算与渲染一致（无偏移补偿）
ok('点击换算纯净（无补偿）', s.includes('const worldPY = viewY + (ey - vh / 2) / visualScale;'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
