// clampCamera v2 自检（中心行偏移）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 结构
ok('阳台中心行 11.5', s.includes('const centerY = 11.5 * STEP;'));
ok('街道中心行 0（0.5STEP）', s.includes('const centerY = 0.5 * STEP;'));
ok('街道边界按行中心（-18+0.5）', s.includes('const minY = (-18 * STEP) + 0.5 * STEP + visH / 2;'));
ok('街道横向无限（仅保 minX）', s.includes('const minX = 0.5 * STEP;') && s.includes('viewX = Math.max(minX, viewX);') && !s.includes('halfScreenW * 2'));
ok('阳台横向不限制（环视）', !s.includes('worldW - visW / 2, viewX'));

// 2. 模拟：街道纵向边界（行中心）
function clampStreetY(viewY, vh, scale, STEP) {
  const centerY = 0.5 * STEP;
  const worldH = 36 * STEP;
  const visH = vh / scale;
  if (worldH <= visH) return centerY;
  const minY = (-18 * STEP) + 0.5 * STEP + visH / 2;
  const maxY = (17 * STEP) + 0.5 * STEP - visH / 2;
  return Math.max(minY, Math.min(maxY, viewY));
}
const STEP = 226.4, vh = 1030;
// 世界 > 视口（scale=0.3）：锁边界
const y1 = clampStreetY(-99999, vh, 0.3, STEP);
const visH = vh / 0.3;
const expectMin = (-18 * STEP) + 0.5 * STEP + visH / 2;
ok('街道锁上界（首行中心+半视口）', Math.abs(y1 - expectMin) < 1);
const y2 = clampStreetY(99999, vh, 0.3, STEP);
const expectMax = (17 * STEP) + 0.5 * STEP - visH / 2;
ok('街道锁下界（末行中心-半视口）', Math.abs(y2 - expectMax) < 1);
// 世界 ≤ 视口：居中（行 0 中心）
const y3 = clampStreetY(12345, vh, 0.05, STEP);
ok('街道全可见 → 居中（0.5STEP）', Math.abs(y3 - 0.5 * STEP) < 1);

// 3. 模拟：阳台纵向
function clampBalconyY(viewY, vh, scale, STEP) {
  const centerY = 11.5 * STEP;
  const worldH = 24 * STEP;
  const visH = vh / scale;
  if (worldH <= visH) return centerY;
  const minY = 0.5 * STEP + visH / 2;
  const maxY = 23.5 * STEP - visH / 2;
  return Math.max(minY, Math.min(maxY, viewY));
}
const b1 = clampBalconyY(-99999, vh, 0.5, STEP);
ok('阳台锁上界（行 0 中心+半视口）', Math.abs(b1 - (0.5 * STEP + vh / 0.5 / 2)) < 1);
const b2 = clampBalconyY(99999, vh, 0.5, STEP);
ok('阳台锁下界（行 23 中心-半视口）', Math.abs(b2 - (23.5 * STEP - vh / 0.5 / 2)) < 1);
const b3 = clampBalconyY(0, vh, 0.05, STEP);
ok('阳台全可见 → 居中（11.5STEP）', Math.abs(b3 - 11.5 * STEP) < 1);

// 4. 横向无限验证
ok('viewX 无上限（向左无限）', !s.includes('minX + halfScreenW * 2'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
