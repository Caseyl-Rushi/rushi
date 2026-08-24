// 修复"契约壁无法进萤火巷"：cancelScaleAnim 只打断归位阶段（缩放进行中不打断），打断后立即场景切换
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `  // 打断缩放/归位动画（用户拖动时调用——防"拖动撞墙"：归位动画每帧拉回视口）
  function cancelScaleAnim() { if (scaleAnimId) { cancelAnimationFrame(scaleAnimId); scaleAnimId = null; } zoomAnchor = null; }`;
const new1 = `  // 打断缩放/归位动画（用户拖动时调用——防"拖动撞墙"：归位动画每帧拉回视口）
  // 只打断"归位阶段"（currentScale === targetScale：缩放已到位，在拉视口）
  // 进行中的缩放动画不打断——否则契约壁放大一半被点鼠标打断 → 卡在中间倍率 → 无法进入萤火巷
  function cancelScaleAnim() {
    if (scaleAnimId && currentScale === targetScale) {
      cancelAnimationFrame(scaleAnimId); scaleAnimId = null; zoomAnchor = null;
      checkSceneSwitch(); render();  // 缩放已到位：立即执行场景切换（防卡在 4 倍阳台）
    }
  }`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('入场修复 OK');
