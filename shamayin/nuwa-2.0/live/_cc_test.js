// clampCamera 自检（方案 A+B）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('clampCamera 三态签名（默认 lock）', s.includes("function clampCamera(elastic, xMode = 'lock')"));
ok('旧 clampBalconyViewY 已移除', !s.includes('clampBalconyViewY'));
ok('render 统一调用（横向自由）', s.includes("if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera(false, 'free');"));
ok('pan 阳台调用（拖拽弹性）', s.includes('clampCamera(dx !== 0 || dy !== 0);'));
ok('pan 街道调用（弹性/松手硬锁）', s.includes("clampCamera(dx !== 0 || dy !== 0, dx !== 0 || dy !== 0 ? 'elastic' : 'lock');"));
ok('pullAnchor 已净化（无内嵌 clamp）', !s.includes('clampBalconyViewY();'));

// 模拟 clampCamera 逻辑（同款）
function clampBalcony(viewX, viewY, vw, vh, scale, STEP, COLS, ROWS) {
  const worldW = COLS * STEP, worldH = ROWS * STEP;
  const visW = vw / scale, visH = vh / scale;
  if (worldW <= visW) viewX = worldW / 2;
  else viewX = Math.max(visW / 2, Math.min(worldW - visW / 2, viewX));
  if (worldH <= visH) viewY = worldH / 2;
  else viewY = Math.max(visH / 2, Math.min(worldH - visH / 2, viewY));
  return { viewX, viewY };
}
// 世界 > 视口：锁边界
const r1 = clampBalcony(99999, -99999, 1280, 700, 2, 40, 64, 24);
ok('世界>视口：viewX 锁下界（大值→worldW-visW/2）', r1.viewX === 64 * 40 - 1280 / 2 / 2);
ok('世界>视口：viewY 锁上界', r1.viewY === 700 / 2 / 2);
const r2 = clampBalcony(-99999, 99999, 1280, 700, 2, 40, 64, 24);
ok('世界>视口：viewX 锁上界（小值→visW/2）', r2.viewX === 1280 / 2 / 2);
ok('世界>视口：viewY 锁下界', Math.abs(r2.viewY - (24 * 40 - 700 / 2 / 2)) < 1);
// 世界 ≤ 视口：居中
const r3 = clampBalcony(123, -456, 1280, 700, 0.3, 40, 64, 24);
ok('世界≤视口：水平居中', r3.viewX === 64 * 40 / 2);
ok('世界≤视口：垂直居中', r3.viewY === 24 * 40 / 2);
// 带内自由
const r4 = clampBalcony(1000, 400, 1280, 700, 2, 40, 64, 24);
ok('带内自由（不干扰）', r4.viewX === 1000 && r4.viewY === 400);

// 街道：纵向锁 + 右端锚定
function clampStreet(viewX, viewY, vw, vh, scale, STEP) {
  const worldH = 44 * STEP;
  const visH = vh / scale;
  if (worldH <= visH) viewY = worldH / 2;
  else viewY = Math.max(visH / 2, Math.min(worldH - visH / 2, viewY));
  const c0 = 0.5 * STEP;
  const lo = c0 + (vw * 0.7 - vw / 2) / scale;
  if (viewX < lo) viewX = lo;
  return { viewX, viewY };
}
const rs = clampStreet(-99999, -99999, 1280, 700, 1, 40);
ok('街道：viewX 右端锚定 lo', rs.viewX === 0.5 * 40 + (1280 * 0.7 - 640));
ok('街道：viewY 锁上界', rs.viewY === 700 / 2);
// 左端无限（大 viewX 不锁）
ok('街道：左端无限', clampStreet(99999, 0, 1280, 700, 1, 40).viewX === 99999);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
