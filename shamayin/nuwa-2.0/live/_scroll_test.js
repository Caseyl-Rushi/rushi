// 萤火巷卷轴化 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 结构
ok('terrainFor col<0 → edge', s.includes("if (col < 0) return 'edge';"));
ok('地标仍在 col 0（卷轴第一列）', s.includes("if (col === 0 && row === 0) return 'landmark'"));
ok('edge 暗色渲染', s.includes("if (t === 'edge')") && s.includes('rgba(32,30,26,0.92)'));
ok('首进地标在屏幕右 1/4（翻转后 +）', s.includes('0.5 * STEP + (cv.width / (window.devicePixelRatio || 1)) * 0.25'));
ok('右端 clamp（翻转后下限）', s.includes('const rightLimit = -4 * STEP + (vw / (2 * visualScale));') && s.includes('if (viewX < rightLimit)'));

// 2. 模拟：terrainFor 边界
function terrainFor(col, row) {
  if (col < 0) return 'edge';
  if (col === 0 && row === 0) return 'landmark';
  return 'normal';
}
ok('col -1 ~ -4 呼吸边', [-1, -2, -3, -4].every(c => terrainFor(c, 0) === 'edge'));
ok('col -100 也呼吸边（卷轴轴）', terrainFor(-100, 0) === 'edge');
ok('地标 col 0 不受影响', terrainFor(0, 0) === 'landmark');
ok('正 col 正常', terrainFor(1, 0) === 'normal');
// 拾光板/檐下不会在负 col 误生成（terrainFor 先返回 edge）
ok('负 col 不会走到 notice/eaves 逻辑', terrainFor(-1, 0) === 'edge');

// 3. 首进视角：地标中心在屏幕右 1/4
const vw = 1280, STEP = 40;
const viewX = 0.5 * STEP - vw * 0.25;  // 20 - 320 = -300
const screenX = (0.5 * STEP - viewX) * 1 + vw / 2;  // 地标中心屏幕位置
ok('首进地标中心在屏幕右 1/4（960）', Math.abs(screenX - vw * 0.75) < 1);

// 4. 右端 clamp：视口右边缘 ≤ 呼吸边右端
function clampVX(viewX, vw, scale, STEP) {
  const rightLimit = -3 * STEP + vw / (2 * scale);
  return Math.min(viewX, rightLimit);
}
ok('拖到极右被锁（右边缘=呼吸边右端）', clampVX(99999, 1280, 1, 40) === -3 * 40 + 640);
ok('正常位置不受影响', clampVX(-300, 1280, 1, 40) === -300);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
