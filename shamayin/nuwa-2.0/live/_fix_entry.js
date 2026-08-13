const fs = require('fs');
const path = require('path');
const fp = path.resolve('integrated.html');
let s = fs.readFileSync(fp, 'utf8');

// 1. Add streetLastViewX/Y after streetViewX/Y
s = s.replace(
  "let streetViewX = 0, streetViewY = 0;  // 保存街道视角（进入阳台时暂存，切回时恢复）",
  "let streetViewX = 0, streetViewY = 0;\n  let streetLastViewX = null, streetLastViewY = null;  // 离开街道保存位置"
);

// 2. Street entry: use saved position or 0
s = s.replace(
  "if (sceneMode === 'street') { viewX = 0; viewY = 0; }",
  "if (sceneMode === 'street') { viewX = streetLastViewX || 0; viewY = streetLastViewY || 0; }\n    if (sceneMode === 'balcony') { viewX = 8 * STEP; viewY = (16-1)*STEP/2; }"
);

// 3. Save street position on leave
s = s.replace(
  "} else if (currentScale <= SCENE_ZOOM_BALCONY && sceneMode !== 'balcony') {\n      sceneMode = 'balcony';",
  "} else if (currentScale <= SCENE_ZOOM_BALCONY && sceneMode !== 'balcony') {\n      if (sceneMode === 'street') { streetLastViewX = viewX; streetLastViewY = viewY; }\n      sceneMode = 'balcony';"
);

fs.writeFileSync(fp, s, 'utf8');
console.log('Applied');
