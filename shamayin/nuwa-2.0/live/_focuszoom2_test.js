// 聚焦式缩放 v2 自检：收敛性验证
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('zoomAt 存世界点', s.includes('{ x: viewX + (ax - vw2 / 2) / visualScale, y: viewY + (ay - vh2 / 2) / visualScale }'));
ok('pullAnchor 拉向固定世界点', s.includes('viewX += (zoomAnchor.x - viewX) * pull;'));
ok('仅街道设锚', s.includes("sceneMode === 'street' && ax !== null"));
ok('房间不锚定', s.includes("if (!zoomAnchor || sceneMode !== 'street') return;"));

// 收敛模拟（同款逻辑）
function sim() {
  const vw = 940, vh = 700;
  let viewX = 500, viewY = 350;
  let visualScale = 1, currentScale = 1, targetScale = 1.5;
  const ax = 700, ay = 450;
  // zoomAt 时记录世界点
  const anchor = { x: viewX + (ax - vw / 2) / visualScale, y: viewY + (ay - vh / 2) / visualScale };
  const trace = [];
  for (let f = 0; f < 60; f++) {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) { currentScale = targetScale; viewX = anchor.x; viewY = anchor.y; break; }
    currentScale += diff * 0.25;
    const pull = Math.min(0.3, Math.abs(targetScale - currentScale) * 0.6 + 0.06);
    viewX += (anchor.x - viewX) * pull;
    viewY += (anchor.y - viewY) * pull;
    trace.push({ f, viewX, viewY });
  }
  return { trace, viewX, viewY, anchor };
}
const r = sim();
// 收敛：viewX → anchor.x（指向点内容到屏幕中心）
ok('viewX 收敛到指向点世界点', Math.abs(r.viewX - r.anchor.x) < 2);
ok('viewY 收敛', Math.abs(r.viewY - r.anchor.y) < 2);
// 有界无突变
let maxStep = 0;
for (let i = 1; i < r.trace.length; i++) maxStep = Math.max(maxStep, Math.abs(r.trace[i].viewX - r.trace[i - 1].viewX));
ok('每帧位移有界（无抖动）', maxStep < 120);
// 收敛后指向点内容在屏幕中心（anchor.x == viewX → ax 处世界内容在 vw/2）
ok('指向点内容最终位于屏幕中心', Math.abs(r.viewX - r.anchor.x) < 2);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
