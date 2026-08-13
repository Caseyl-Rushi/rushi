// 房间最小缩放对称 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. liftY 公式（与源码同款）
function liftY(vh, STEP, visualScale) {
  return Math.max(0, Math.min(40, (vh - 24 * STEP * visualScale) * 0.5));
}
// 最小缩放：24 行 = vh-60（minVisual 公式）→ 剩余 60 → lift 30 → 上下各 30
const STEP = 40, vh = 940, minScale = (vh - 60) / (24 * STEP);
ok('最小缩放 lift=30（上下各留 30 对称）', liftY(vh, STEP, minScale) === 30);
// 放大：格子大，剩余空间多 → lift 封顶 40
ok('放大时 lift 封顶 40', liftY(vh, STEP, 2) === 40);
// 极端：撑满甚至超出 → lift=0
ok('超出时 lift=0', liftY(vh, STEP, 3) === 0);
// 对称验证：最小缩放时顶部行 y 和底部行 y 相对可视区对称
const scale = minScale;
const topY = (0 - 12 * STEP) * scale + vh / 2 - liftY(vh, STEP, scale);
const botY = (23 - 12 * STEP) * scale + vh / 2 - liftY(vh, STEP, scale);
const topGap = topY;                     // 顶部到屏幕顶
const botGap = vh - botY;                // 底部到屏幕底
ok('顶部余量 ≈ 底部余量（对称）', Math.abs(topGap - botGap) < 1);
console.log('   topGap=' + topGap.toFixed(1) + ', botGap=' + botGap.toFixed(1));
// 不超出：topY >= 0 且 botY <= vh
ok('最小缩放不超出屏幕', topY >= -0.01 && botY <= vh + 0.01);

// 2. 渲染与 getCell 公式一致
const renderSeg = s.substring(s.indexOf('const liftY = sceneMode'), s.indexOf('const liftY = sceneMode') + 120);
const gcSeg = s.substring(s.indexOf('const liftY = sceneMode', s.indexOf('function getCell')), s.indexOf('const liftY = sceneMode', s.indexOf('function getCell')) + 120);
ok('渲染与点击用同一公式', renderSeg.includes('(vh - 24 * STEP * visualScale) * 0.5') && gcSeg.includes('(vh - 24 * STEP * visualScale) * 0.5'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
