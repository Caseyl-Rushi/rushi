// 街道呼吸边 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. terrainFor 边界（同款逻辑）
function terrainFor(col, row) {
  if (row < -18 || row >= 18) return 'edge';
  if (col === 0 && row === 0) return 'landmark';
  return 'normal';
}
ok('row -18 正常地形', terrainFor(5, -18) !== 'edge');
ok('row 17 正常地形', terrainFor(5, 17) !== 'edge');
ok('row -19 呼吸边', terrainFor(5, -19) === 'edge');
ok('row 18 呼吸边', terrainFor(5, 18) === 'edge');
ok('row 50 呼吸边（远拖）', terrainFor(5, 50) === 'edge');
ok('地标 (0,0) 不受影响', terrainFor(0, 0) === 'landmark');

// 2. 渲染分支
ok('edge 暗色渲染', s.includes("if (t === 'edge')") && s.includes('rgba(32,30,26,0.92)'));
ok('edge 渲染在 eaves 前', s.indexOf("if (t === 'edge')") < s.indexOf("if (t === 'eaves')"));

// 3. 呼吸边锁逻辑（同款模拟）
function clampStreet(viewY, vh, visualScale, STEP) {
  const sGridH = 40 * STEP;
  const sVisH = vh / visualScale;
  if (sGridH <= sVisH) return sGridH / 2;
  return Math.max(sVisH / 2, Math.min(sGridH - sVisH / 2, viewY));
}
const STEP = 40;
// 视口高 720，scale 1 → sVisH = 720 < 1600 → clamp
ok('拖到上方边界被锁（-1000 → 360）', clampStreet(-1000, 720, 1, STEP) === 360);
ok('拖到下方边界被锁（+10000 → 1240）', clampStreet(10000, 720, 1, STEP) === 1600 - 360);
ok('带内自由（800 不变）', clampStreet(800, 720, 1, STEP) === 800);
// 全可见（缩放极小，视口 > 网格）→ 居中
ok('全可见时居中', clampStreet(-500, 2000, 1, STEP) === 800);
// 源码含锁
ok('源码含街道呼吸边锁', s.includes('const sGridH = 40 * STEP') && s.includes('viewY = sGridH / 2'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
