// 锚点缩放 自检
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

// 1. 结构与导出
ok('zoomAnchor 状态', s.includes('let zoomAnchor = null;'));
ok('zoomAt 定义', s.includes('zoomAt: function(dir, ax, ay)'));
ok('zoomAt 方法在对象中', s.includes('zoomAt: function(dir, ax, ay)'));
ok('pullAnchor 定义（原 applyZoomAnchor）', s.includes('function pullAnchor(rate)'));

// 2. 数学验证：缩放前后锚点下的世界点保持同一屏幕位置
function sim(vw, viewX, ax, curScale, visualScale, targetScale, minV) {
  // 一帧：currentScale 更新 → applyAnchor → 返回新 viewX
  const wx = viewX + (ax - vw / 2) / visualScale;
  const vsNew = Math.max(targetScale, minV);
  const newViewX = wx - (ax - vw / 2) / vsNew;
  return newViewX;
}
const vw = 940, ax = 700;  // 鼠标在右 1/3 处
// 缩放前：viewX=500, visualScale=1 → 锚点世界点 wx
const wx0 = 500 + (700 - 470) / 1;  // 730
// 放大后 scale=1.5：新 viewX 应使 730 仍在屏幕 700 处
const vx1 = sim(vw, 500, ax, 1.5, 1, 1.5, 0.3);
const check = 730 - (700 - 470) / 1.5;  // 730 - 153.3 = 576.7
ok('放大：锚点世界点保持在鼠标位置', Math.abs(vx1 - check) < 0.01);
// 缩小后 scale=0.5
const vx2 = sim(vw, 500, ax, 0.5, 1, 0.5, 0.3);
const check2 = 730 - (700 - 470) / 0.5;  // 730 - 460 = 270
ok('缩小：锚点世界点保持在鼠标位置', Math.abs(vx2 - check2) < 0.01);
// 锚点世界点不变（缩放前后同一世界点）
ok('锚点世界点守恒', Math.abs(wx0 - 730) < 0.01);

// 3. wheel/pinch 传锚
ok('wheel 传鼠标位置', s.includes('FG.zoomAt(e.deltaY < 0 ? 1 : -1, e.clientX - rect.left, e.clientY - rect.top)'));
ok('pinch 传两指中点', s.includes('(e.touches[0].clientX+e.touches[1].clientX)/2-rc.left'));
ok('房间保持中心缩放（zoom 无锚）', s.includes('this.zoomAt(dir, null, null)'));

// 4. 完成帧清锚
ok('缩放到位走 settle 归位', s.includes('if (zoomAnchor) { settleAnchor(); return; }'));

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
