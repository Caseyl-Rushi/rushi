// 聚焦式缩放 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 结构
ok('zoomAt 方法', s.includes('zoomAt: function(dir, ax, ay)'));
ok('仅街道设锚', s.includes("sceneMode === 'street' && ax !== null"));
ok('pullAnchor 定义', s.includes('function pullAnchor()'));
ok('pullAnchor 增量拉近', s.includes('viewX += (wx - viewX) * pull'));
ok('pull 与缩放速度同步', s.includes('Math.abs(targetScale - currentScale) * 0.6 + 0.06'));
ok('房间不锚定（pull 里 sceneMode 检查）', s.includes("if (!zoomAnchor || sceneMode !== 'street') return;"));
ok('wheel/pinch 传锚', s.includes('FG.zoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - rect.left, e.clientY - rect.top)') && s.includes('FG.zoomAt(d>pinchStart?1:-1,mx,my)'));

// 2. 模拟：指向点内容向中心收敛（多帧）
function simFrames() {
  const vw = 940, vh = 700;
  let viewX = 500, viewY = 350;
  let visualScale = 1, currentScale = 1, targetScale = 1.5;
  const anchor = { x: 700, y: 450 };  // 指向点（右下）
  const trace = [];
  for (let f = 0; f < 40; f++) {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) { currentScale = targetScale; break; }
    currentScale += diff * 0.25;
    const wx = viewX + (anchor.x - vw / 2) / visualScale;
    const wy = viewY + (anchor.y - vh / 2) / visualScale;
    const pull = Math.min(0.3, Math.abs(targetScale - currentScale) * 0.6 + 0.06);
    viewX += (wx - viewX) * pull;
    viewY += (wy - viewY) * pull;
    visualScale = currentScale;
    trace.push({ f, viewX, viewY });
  }
  return { trace, viewX, viewY };
}
const r = simFrames();
ok('指向点内容向中心收敛（viewX 增大→730 方向）', r.viewX > 650 && r.viewX < 800);
ok('viewY 同步收敛', r.viewY > 380 && r.viewY < 500);
// 无突变：每帧位移有界
let maxStep = 0;
for (let i = 1; i < r.trace.length; i++) {
  maxStep = Math.max(maxStep, Math.abs(r.trace[i].viewX - r.trace[i - 1].viewX));
}
ok('每帧位移有界（无飞出/抖动）', maxStep < 120);
// 增量收敛：不超调中心太多（指向点世界点最终≈视口中心）
ok('最终指向内容接近中心', Math.abs(r.viewX - 730) < 130);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
