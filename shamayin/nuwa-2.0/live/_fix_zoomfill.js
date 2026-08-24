// 修复：缩放过程白边——smoothZoom/settleAnchor 期间展开范围跟随（节流请求）+ 收敛后精确展开
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. requestViewport 加节流（force 时 250ms 间隔，防阵元压力）
const old1 = `  function requestViewport(force) {
    // 阳台场景：环视矩阵 16×64
    if (sceneMode === 'balcony') {`;
const new1 = `  let lastReqAt = 0;  // 展开请求节流（缩放动画 60fps 时约每秒 4 次强制请求，防阵元压力）
  function requestViewport(force) {
    const nowT = Date.now();
    if (force && nowT - lastReqAt < 250) return;  // 强制请求节流
    if (force) lastReqAt = nowT;
    // 阳台场景：环视矩阵 16×64
    if (sceneMode === 'balcony') {`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 2. smoothZoom 每帧：展开跟随（节流）
const old2 = `    currentScale += diff * 0.25;  // 每帧移动 25% 剩余距离
    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心匀速移动
    render();
    scaleAnimId = requestAnimationFrame(smoothZoom);`;
const new2 = `    currentScale += diff * 0.25;  // 每帧移动 25% 剩余距离
    if (zoomAnchor) pullAnchor();  // 聚焦：指向点内容向屏幕中心匀速移动
    requestViewport(true);  // 缩放动画中：视野变化 → 展开范围跟随（节流兜底，防缩放过程白边）
    render();
    scaleAnimId = requestAnimationFrame(smoothZoom);`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

// 3. smoothZoom 收敛：最终精确展开
const old3 = `    if (Math.abs(diff) < 0.005) {
      currentScale = targetScale;
      scaleAnimId = null;
      if (zoomAnchor) { settleAnchor(); return; }  // 缩放到位 → 平滑归位（不 snap）
      checkSceneSwitch();
      render();  // 最后一帧用到达目标后的 scale 重绘，覆盖层检测在此触发
      return;
    }`;
const new3 = `    if (Math.abs(diff) < 0.005) {
      currentScale = targetScale;
      scaleAnimId = null;
      if (zoomAnchor) { settleAnchor(); return; }  // 缩放到位 → 平滑归位（不 snap）
      checkSceneSwitch();
      requestViewport(true);  // 缩放到位：最终精确展开（白边彻底消失）
      render();  // 最后一帧用到达目标后的 scale 重绘，覆盖层检测在此触发
      return;
    }`;
if (!s.includes(old3)) { console.log('FAIL 3'); process.exit(1); }
s = s.replace(old3, new3);

// 4. settleAnchor：归位移动时展开跟随
const old4 = `    pullAnchor(0.2);  // 归位更柔和，不突兀
    const dx = Math.abs(zoomAnchor.x - viewX), dy = Math.abs(zoomAnchor.y - viewY);
    if (dx < 1 && dy < 1) { zoomAnchor = null; checkSceneSwitch(); render(); return; }
    render();
    scaleAnimId = requestAnimationFrame(settleAnchor);`;
const new4 = `    pullAnchor(0.2);  // 归位更柔和，不突兀
    const dx = Math.abs(zoomAnchor.x - viewX), dy = Math.abs(zoomAnchor.y - viewY);
    if (dx < 1 && dy < 1) { zoomAnchor = null; checkSceneSwitch(); requestViewport(true); render(); return; }
    requestViewport(true);  // 归位移动：展开跟随（节流）
    render();
    scaleAnimId = requestAnimationFrame(settleAnchor);`;
if (!s.includes(old4)) { console.log('FAIL 4'); process.exit(1); }
s = s.replace(old4, new4);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('缩放展开跟随 OK');
