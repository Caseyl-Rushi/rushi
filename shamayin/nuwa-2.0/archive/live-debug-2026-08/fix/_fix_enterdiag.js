// 入场诊断：checkSceneSwitch 街道分支 + zoomAt 覆盖层分支——定位"进不去"的确切原因
const fs = require('fs');
let s = fs.readFileSync('integrated.html', 'utf8').replace(/\r\n/g, '\n');

// 1. checkSceneSwitch 街道检查诊断
const old1 = `    if (currentScale >= SCENE_ZOOM_STREET && sceneMode === 'balcony') {
      const colWidth = 16;
      const wallIdx = Math.floor(viewX / (colWidth * STEP));
      if (wallIdx === 0) { sceneMode = 'street'; shouldSwitch = true; }       // 契约壁→萤火巷`;
const new1 = `    if (currentScale >= SCENE_ZOOM_STREET && sceneMode === 'balcony') {
      const colWidth = 16;
      const wallIdx = Math.floor(viewX / (colWidth * STEP));
      if (window.location.search.includes('debug=1') && currentScale >= SCENE_ZOOM_STREET) console.log('[切换] 街道检查: scale=' + currentScale.toFixed(2) + ' wallIdx=' + wallIdx + ' viewX=' + viewX.toFixed(0) + ' 防抖余量=' + (now - lastSceneSwitch) + 'ms');
      if (wallIdx === 0) { sceneMode = 'street'; shouldSwitch = true; }       // 契约壁→萤火巷`;
if (!s.includes(old1)) { console.log('FAIL 1'); process.exit(1); }
s = s.replace(old1, new1);

// 2. zoomAt 覆盖层分支诊断（overlayMode 卡住会吞掉缩放）
const old2 = `    if (overlayMode === 'interior') {
        overlayScale *= (dir > 0 ? 1.2 : 1/1.2);
        if (overlayScale < 0.5) { overlayMode = null; overlayCells = []; }`;
const new2 = `    if (overlayMode === 'interior') {
        if (window.location.search.includes('debug=1')) console.log('[缩放] 覆盖层分支(缩放被覆盖层吞掉): overlayScale=' + overlayScale.toFixed(2));
        overlayScale *= (dir > 0 ? 1.2 : 1/1.2);
        if (overlayScale < 0.5) { overlayMode = null; overlayCells = []; }`;
if (!s.includes(old2)) { console.log('FAIL 2'); process.exit(1); }
s = s.replace(old2, new2);

fs.writeFileSync('integrated.html', s.replace(/\n/g, '\r\n'));
console.log('入场诊断 OK');
