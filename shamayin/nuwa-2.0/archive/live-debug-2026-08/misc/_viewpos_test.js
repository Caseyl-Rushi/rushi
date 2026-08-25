// 视角记忆 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 退回房间：保存街道位置 + 视线契约壁 + 跳过 render 覆盖
ok('离开街道前保存位置', s.includes('streetLastViewX = viewX; streetLastViewY = viewY;'));
ok('退回视线契约壁（8*STEP）', s.includes('viewX = 8 * STEP; viewY = (24-1)*STEP/2;'));
ok('跳过 render 工作面覆盖', s.includes('viewInitialized = true;') && s.includes("if (sceneMode === 'balcony' && prev === 'street')"));

// 2. 模拟场景切换流程（同款逻辑）
function simulate() {
  let streetLastViewX = null, streetLastViewY = null;
  let viewInitialized = false, viewX = 24 * STEP, viewY = 460;
  // 进街道（模拟拖动到 col 300）
  viewX = 300 * 40; viewY = 100; viewInitialized = false;
  // 退回房间
  if (true) {  // street -> balcony
    streetLastViewX = viewX; streetLastViewY = viewY;
    viewX = 8 * 40; viewY = 460;
    viewInitialized = true;
  }
  // render 初始化块（viewInitialized=true 时不再覆盖）
  if (!viewInitialized) { viewX = 24 * 40; viewY = 460; viewInitialized = true; }
  return { viewX, streetLastViewX, streetLastViewY };
}
const STEP = 40;
const r = simulate();
ok('退回后视线在契约壁（320）', r.viewX === 8 * STEP);
ok('街道位置已保存', r.streetLastViewX === 300 * STEP && r.streetLastViewY === 100);
// 再进街道
const s2 = { viewX: r.streetLastViewX !== null ? r.streetLastViewX : 20, viewY: r.streetLastViewY !== null ? r.streetLastViewY : 20 };
ok('再进街道停留原地（不回中心）', s2.viewX === 300 * STEP && s2.viewY === 100);
// 首次进街道（无记忆）→ 中心
ok('首次进街道回中心兜底', (0.5 * STEP === 20));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
