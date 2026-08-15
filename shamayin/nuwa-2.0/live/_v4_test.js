// v4 自检：缩小后 viewY 越界被每帧 clamp
const fs = require('fs');
const s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log('✅ ' + n); } else { fail++; console.log('❌ ' + n); } };

ok('render 每帧 clampCamera（横向自由）', s.includes("if (sceneMode === 'balcony' || sceneMode === 'street') clampCamera(false, 'free');"));

// 模拟：放大到顶部边缘（viewY≈0）→ 缩小（visH 变大）→ clamp 生效
function clampViewY(viewY, vh, visualScale, STEP, ROWS) {
  const visH = vh / visualScale;
  const gridH = ROWS * STEP;
  if (gridH <= visH) return gridH / 2;
  return Math.max(visH / 2, Math.min(gridH - visH / 2, viewY));
}
const STEP = 40, ROWS = 24, vh = 940;
// 放大后：visualScale 1.5，viewY=0（顶部边缘）
const viewY_zoomIn = 0;
const clampedAtZoomIn = clampViewY(viewY_zoomIn, vh, 1.5, STEP, ROWS);
// 放大时 visH = 940/1.5 = 626.7，gridH = 960 → clamp [313.3, 646.7] → viewY 0 → 313.3
ok('放大时边缘被 clamp 到可视区', clampedAtZoomIn === 313.33 || Math.abs(clampedAtZoomIn - 313.3) < 1);
// 缩小后：visualScale 0.5，viewY 若保持 313 → visH = 1880 > gridH 960 → 全可见居中 480
const viewY_afterShrink = clampViewY(313.3, vh, 0.5, STEP, ROWS);
ok('缩小后全可见 → 居中（不留白）', viewY_afterShrink === 480);
// 部分可见场景：scale 1.0 → visH 940, gridH 960 → clamp [470, 490]
const viewY_mid = clampViewY(0, vh, 1.0, STEP, ROWS);
ok('中间缩放：越界被贴边（470）', viewY_mid === 470);

console.log('\n结果: ' + pass + ' 通过, ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
