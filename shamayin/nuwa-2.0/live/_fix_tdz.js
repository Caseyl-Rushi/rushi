// 修复 settleFrames TDZ：改为函数属性时间戳（彻底避开 let 声明位置问题）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const old1 = `  // 归位续拉：缩放动画结束后，视口继续平滑滑向指向点（收敛到中心，无跳变）
  let settleFrames = 0;  // 归位超时保护：300 帧（5s）强制结束——防异常让归位永远跑（撞墙兜底）
  function settleAnchor() {
    if (!zoomAnchor) { checkSceneSwitch(); render(); return; }
    pullAnchor(0.2);  // 归位更柔和，不突兀
    const dx = Math.abs(zoomAnchor.x - viewX), dy = Math.abs(zoomAnchor.y - viewY);
    if ((dx < 1 && dy < 1) || ++settleFrames > 300) { zoomAnchor = null; settleFrames = 0; checkSceneSwitch(); requestViewport(true); render(); return; }
    requestViewport(true);  // 归位移动：展开跟随（节流）
    render();
    scaleAnimId = requestAnimationFrame(settleAnchor);
  }`;
const new1 = `  // 归位续拉：缩放动画结束后，视口继续平滑滑向指向点（收敛到中心，无跳变）
  // 超时保护用函数属性（settleAnchor._t0）——避免 let 在函数声明前的 TDZ 问题
  function settleAnchor() {
    if (!zoomAnchor) { checkSceneSwitch(); render(); return; }
    if (!settleAnchor._t0) settleAnchor._t0 = Date.now();  // 归位开始时间
    pullAnchor(0.2);  // 归位更柔和，不突兀
    const dx = Math.abs(zoomAnchor.x - viewX), dy = Math.abs(zoomAnchor.y - viewY);
    if ((dx < 1 && dy < 1) || Date.now() - settleAnchor._t0 > 5000) {  // 收敛或 5s 超时强制结束（防异常卡死）
      settleAnchor._t0 = null; zoomAnchor = null;
      checkSceneSwitch(); requestViewport(true); render(); return;
    }
    requestViewport(true);  // 归位移动：展开跟随（节流）
    render();
    scaleAnimId = requestAnimationFrame(settleAnchor);
  }`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);
fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('TDZ 修复 OK');
