// 撞墙修复（实际文本修正版）
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');
const done = [];

// 1. mousedown 打断归位
const old1 = `    cv.addEventListener('mousedown', e => {
      dragStartX = e.clientX; dragStartY = e.clientY;
      lastX = e.clientX; lastY = e.clientY;
      isDragging = false; velX = velY = 0; if(inertiaId){cancelAnimationFrame(inertiaId);inertiaId=null;}
    });`;
const new1 = `    cv.addEventListener('mousedown', e => {
      dragStartX = e.clientX; dragStartY = e.clientY;
      lastX = e.clientX; lastY = e.clientY;
      isDragging = false; velX = velY = 0; if(inertiaId){cancelAnimationFrame(inertiaId);inertiaId=null;}
      FG.cancelScaleAnim();  // 用户拖动 = 放弃归位：打断 settleAnchor（否则每帧拉回视口 → 拖动撞墙）
    });`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1); done.push('mousedown');

// 2. touchstart 打断（实际文本）
const old2 = `isDragging=false;velX=velY=0;if(inertiaId){cancelAnimationFrame(inertiaId);inertiaId=null;}} if(e.touches.length===2)`;
const new2 = `isDragging=false;velX=velY=0;if(inertiaId){cancelAnimationFrame(inertiaId);inertiaId=null;}FG.cancelScaleAnim();} if(e.touches.length===2)`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2); done.push('touchstart');

// 3. FG 导出 cancelScaleAnim
const old3 = `  return { init, render, getCell, requestViewport, cellCount: () => cells.length, CELL: () => CELL, GAP: () => G`;
const new3 = `  // 打断缩放/归位动画（用户拖动时调用——防"拖动撞墙"：归位动画每帧拉回视口）
  function cancelScaleAnim() { if (scaleAnimId) { cancelAnimationFrame(scaleAnimId); scaleAnimId = null; } zoomAnchor = null; }
  return { init, render, getCell, requestViewport, cancelScaleAnim, cellCount: () => cells.length, CELL: () => CELL, GAP: () => G`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3); done.push('export');

// 4. settleAnchor 超时保护
const old4 = `  function settleAnchor() {
    if (!zoomAnchor) { checkSceneSwitch(); render(); return; }
    pullAnchor(0.2);  // 归位更柔和，不突兀
    const dx = Math.abs(zoomAnchor.x - viewX), dy = Math.abs(zoomAnchor.y - viewY);
    if (dx < 1 && dy < 1) { zoomAnchor = null; checkSceneSwitch(); requestViewport(true); render(); return; }
    requestViewport(true);  // 归位移动：展开跟随（节流）
    render();
    scaleAnimId = requestAnimationFrame(settleAnchor);
  }`;
const new4 = `  let settleFrames = 0;  // 归位超时保护：300 帧（5s）强制结束——防异常让归位永远跑（撞墙兜底）
  function settleAnchor() {
    if (!zoomAnchor) { checkSceneSwitch(); render(); return; }
    pullAnchor(0.2);  // 归位更柔和，不突兀
    const dx = Math.abs(zoomAnchor.x - viewX), dy = Math.abs(zoomAnchor.y - viewY);
    if ((dx < 1 && dy < 1) || ++settleFrames > 300) { zoomAnchor = null; settleFrames = 0; checkSceneSwitch(); requestViewport(true); render(); return; }
    requestViewport(true);  // 归位移动：展开跟随（节流）
    render();
    scaleAnimId = requestAnimationFrame(settleAnchor);
  }`;
if (!s.includes(old4)) { console.log('FAIL 4'); process.exit(1); }
s = s.replace(old4, new4); done.push('settle');

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('撞墙修复 OK: ' + done.join(', '));
