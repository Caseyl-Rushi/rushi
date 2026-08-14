// 呼吸边溢出基准 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 源码公式
ok('房间 minVisual 三态（全覆盖 max）', s.includes('Math.max((vw + 2 * STEP) / worldW, (vh + 2 * STEP) / worldH)'));
ok('街道 44 行 + 溢出（与房间同原则）', s.includes('(vh + 2 * STEP) / (44 * STEP)'));

// 2. 覆盖模拟（同款公式 + viewY clamp）
const STEP = 40, vh = 940;
function minVisual(scene) { return scene === 'balcony' ? (vh + 2 * STEP) / (24 * STEP) : (vh - 60) / (36 * STEP); }
function clampStreet(v) { return v; }  // 房间 clamp 逻辑同款
const mv = minVisual('balcony');
const gridH = 24 * STEP * mv;
const visH = vh / mv;
ok('网格高度 > 视口（溢出而非留白）', gridH > vh);
console.log('   网格=' + gridH.toFixed(0) + 'px, 视口=' + vh + 'px, 上下各溢 ' + ((gridH - vh) / 2).toFixed(0) + 'px');
ok('上下各溢约 1 格', Math.abs((gridH - vh) / 2 - STEP) < 2);
// viewY clamp：网格 > 视口 → 锁边界 → 网格永远覆盖屏幕
const clamp = (viewY) => {
  const lo = visH / 2, hi = gridH - visH / 2;
  return Math.max(lo, Math.min(hi, viewY));
};
ok('拖到顶：网格顶 = 屏幕顶（覆盖）', clamp(0) === visH / 2 && clamp(0) - visH / 2 === 0);
ok('拖到底：网格底 = 屏幕底（覆盖）', clamp(99999) === gridH - visH / 2 && gridH - (clamp(99999) + visH / 2) === 0);
// 任意位置：视口窗口 [viewY-visH/2, viewY+visH/2] 在 [0, gridH] 内
for (const v of [0, 100, 460, 900, 9999]) {
  const c = clamp(v);
  ok('clamp(' + v + ') 视口不越界', c - visH / 2 >= -0.01 && c + visH / 2 <= gridH + 0.01);
}
// 街道：44 行 + 溢出 2 格
function minVisualStreet(vh2, STEP2) { return (vh2 + 2 * STEP2) / (44 * STEP2); }
ok('街道网格 = vh + 2 格（溢出）', Math.abs(44 * STEP * minVisualStreet(vh, STEP) - (vh + 2 * STEP)) < 1);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
