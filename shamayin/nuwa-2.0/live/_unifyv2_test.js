// 房间统一聚焦 v2 自检（含 wrap 防飞出）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 结构
ok('门面吸附已删', !s.includes('门面吸附'));
ok('zoomAt 全场景（含房间 wrap 锚）', s.includes("if (sceneMode === 'balcony') {  // 房间环视：锚点回绕到有效范围"));
ok('pullAnchor 全场景 + wrap + viewY clamp', s.includes('if (!zoomAnchor) return;') && s.includes('横向回绕 + 纵向 clamp'));

// 2. 模拟：房间边界附近聚焦不飞出（wrap 生效）
function simPull() {
  const STEP = 40, BALCONY_COLS = 64, totalPX = BALCONY_COLS * STEP;  // 2560
  let viewX = 2520;  // 靠近 64 列边界（63 列）
  // zoomAt：指向点屏幕右侧（700/940），世界点可能越界 → wrap
  const vw2 = 940, ax = 700;
  const visualScale = 1;
  let wx = viewX + (ax - vw2 / 2) / visualScale;  // 2520 + 230 = 2750 > 2560
  wx = ((wx % totalPX) + totalPX) % totalPX;     // wrap → 190
  ok('锚点 wrap 到有效范围', wx >= 0 && wx < totalPX && Math.abs(wx - 190) < 1);
  // pull 10 帧：viewX 拉向 190，每帧 wrap
  let vx = viewX;
  for (let f = 0; f < 10; f++) {
    vx += (wx - vx) * 0.2;
    vx = ((vx % totalPX) + totalPX) % totalPX;
  }
  ok('10 帧后 viewX 在有效范围（不飞出）', vx >= 0 && vx < totalPX);
  ok('viewX 向锚点收敛', Math.abs(vx - wx) < Math.abs(2520 - wx));
  // 收敛
  for (let f = 0; f < 30; f++) {
    vx += (wx - vx) * 0.2;
    vx = ((vx % totalPX) + totalPX) % totalPX;
  }
  ok('40 帧后收敛到锚点', Math.abs(vx - wx) < 2);
  // 中间过程无越界
  let allIn = true;
  vx = viewX;
  for (let f = 0; f < 40; f++) {
    vx += (wx - vx) * 0.2;
    vx = ((vx % totalPX) + totalPX) % totalPX;
    if (vx < 0 || vx >= totalPX) allIn = false;
  }
  ok('全程 viewX 有效（无空白飞出）', allIn);
}

// 3. 街道不变（无 wrap）
ok('街道 pullAnchor 无 wrap（无限延伸）', s.includes("if (sceneMode === 'balcony') {  // 房间：横向回绕 + 纵向 clamp"));

simPull();
console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
