const fs = require('fs');
const path = require('path');
const fp = path.resolve('integrated.html');
let s = fs.readFileSync(fp, 'utf8');

// Add overlayBlocked flag when scene switches
s = s.replace(
  "overlayMode = null; overlayCells = []; overlayScale = 1;\n    // 停止平滑缩放动画",
  "overlayMode = null; overlayCells = []; overlayScale = 1; overlayBlocked = true;\n    // 停止平滑缩放动画"
);

// Add guard to overlay detection
s = s.replace(
  "// 建筑内部覆盖层：街道中心格是建筑 + 缩放≥4 → 虚化+九宫格浮起\n    if (sceneMode === 'street' && !overlayMode && currentScale >= SCENE_ZOOM_STREET)",
  "// 建筑内部覆盖层（overlayBlocked防场景切换时误触）\n    if (!overlayBlocked && sceneMode === 'street' && !overlayMode && currentScale >= SCENE_ZOOM_STREET)"
);

// Add unlock when scale drops
s = s.replace(
  "    if (overlayMode === 'interior') {\n      ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(10,8,6,0.55)'",
  "    if (overlayBlocked && currentScale < 3) overlayBlocked = false;\n    if (overlayMode === 'interior') {\n      ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(10,8,6,0.55)'"
);

fs.writeFileSync(fp, s, 'utf8');
console.log('Done');
