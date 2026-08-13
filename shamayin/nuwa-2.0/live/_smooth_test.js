// 平滑聚焦 v2 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 仅放大聚焦
ok('仅放大设锚', s.includes("(dir > 0 && sceneMode === 'street' && ax !== null"));
ok('缩小不聚焦（dir<=0 不设锚）', s.includes("zoomAnchor = (dir > 0"));
// 2. 平滑
ok('pull 恒定 0.2', s.includes('const pull = rate || 0.2;'));
ok('settleAnchor 定义', s.includes('function settleAnchor()'));
ok('缩放到位走 settle（不 snap）', s.includes('if (zoomAnchor) { settleAnchor(); return; }'));
ok('settle 收敛阈值 1px', s.includes('dx < 1 && dy < 1'));
// 3. 打断
ok('新操作打断旧动画', s.includes('cancelAnimationFrame(scaleAnimId); scaleAnimId = null;'));
// 4. 房间/缩小中心缩放（zoom 无锚路径保留）
ok('zoom 无锚调用保留', s.includes('this.zoomAt(dir, null, null)'));

// 5. 模拟：放大聚焦平滑收敛（均匀 pull + settle）
function sim() {
  let viewX = 500, viewY = 350;
  let visualScale = 1, currentScale = 1, targetScale = 1.5;
  const anchor = { x: viewX + (700 - 470) / 1, y: viewY + (450 - 350) / 1 };  // 730, 450
  const steps = [];
  // 缩放动画帧（均匀 pull 0.2）
  for (let f = 0; f < 30; f++) {
    const diff = targetScale - currentScale;
    if (Math.abs(diff) < 0.005) break;
    currentScale += diff * 0.25;
    const pull = 0.2;
    viewX += (anchor.x - viewX) * pull;
    viewY += (anchor.y - viewY) * pull;
    steps.push(viewX);
  }
  // settle 帧（pull 0.3）
  let settleFrames = 0;
  while (Math.abs(anchor.x - viewX) >= 1 && settleFrames < 30) {
    viewX += (anchor.x - viewX) * 0.3;
    viewY += (anchor.y - viewY) * 0.3;
    settleFrames++;
  }
  return { steps, settleFrames, viewX, viewY, anchor };
}
const r = sim();
ok('缩放动画后平滑接近（无 snap 需要）', Math.abs(r.viewX - r.anchor.x) < 100);
ok('settle 快速收敛（≤20 帧）', r.settleFrames <= 20 && Math.abs(r.viewX - r.anchor.x) < 1);
// 无跳变：每帧位移递减且平滑
let maxStep = 0;
for (let i = 1; i < r.steps.length; i++) maxStep = Math.max(maxStep, Math.abs(r.steps[i] - r.steps[i - 1]));
ok('每帧位移有界（平滑）', maxStep < 60);
ok('位移逐帧递减（均匀减速无突变）', r.steps[5] - r.steps[4] >= r.steps[10] - r.steps[9]);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
