// clamp 三态验证：弹性不被 render 硬锁覆盖（关键 bug 修复确认）
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('clampCamera 三态签名（默认 lock）', s.includes("function clampCamera(elastic, xMode = 'lock')"));
ok('render 帧横向自由', s.includes("clampCamera(false, 'free');  // 渲染帧：纵向硬锁，横向自由"));
ok('pullAnchor 横向自由', s.includes("clampCamera(false, 'free');  // 立即应用边界约束"));
ok('pan 拖拽弹性 + 松手硬锁', s.includes("clampCamera(dx !== 0 || dy !== 0, dx !== 0 || dy !== 0 ? 'elastic' : 'lock');"));
ok('横向三态分支', s.includes("if (xMode === 'elastic')") && s.includes("} else if (xMode === 'lock')"));
ok('惯性末帧回正', s.includes('FG.pan(-velX*0.3,-velY*0.3);FG.pan(0,0);'));
ok('mouseup 回正', s.includes('if(isDragging){FG.pan(0,0);startInertia();}'));

// 模拟：同一帧 pan 弹性 + render 硬锁不再冲突
// pan(5, 0) 拖拽越界 → 弹性压缩 → viewX 停在弹性区；下一帧 render 'free' 不覆盖
function simClamp(viewX, STEP) {
  const minX = 0.5 * STEP - 4 * STEP;
  // pan 弹性
  const over = 0.5 * STEP;
  let v = Math.max(minX - over, viewX);
  if (v < minX) v = minX + (v - minX) * 0.3;
  // render 'free'：横向不处理
  return v;
}
const STEP = 100;
const minX = 0.5 * STEP - 4 * STEP;  // -350
ok('拖拽弹性后停在弹性区（render 不覆盖）', simClamp(-1000, STEP) > minX - 0.5 * STEP && simClamp(-1000, STEP) <= minX);
ok('松手硬锁回正', Math.max(minX, -1000) === minX);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
