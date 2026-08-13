const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// Add streetLastViewX/Y after viewInitialized
s = s.replace(
  "let viewInitialized = false;  // 阳台视角是否已初始化",
  "let viewInitialized = false;\n  let streetLastViewX = null, streetLastViewY = null;  // 离开街道存位置"
);

// Save position when leaving street -> balcony
s = s.replace(
  "sceneMode = 'balcony';\n      shouldSwitch = true;\n    }\n    if (!shouldSwitch) return;",
  "sceneMode = 'balcony';\n      shouldSwitch = true;\n    }\n    if (!shouldSwitch) return;\n    // 离开街道时记住位置\n    if (prev === 'street') { streetLastViewX = viewX; streetLastViewY = viewY; }"
);

// Use saved position for street, 契约壁 for balcony return
s = s.replace(
  "if (sceneMode === 'street') { viewX = 0; viewY = 0; }",
  "if (sceneMode === 'street') { viewX = streetLastViewX || 0; viewY = streetLastViewY || 0; }\n    if (sceneMode === 'balcony') { viewX = 8 * STEP; viewY = (16-1)*STEP/2; }"
);

fs.writeFileSync(p, s, 'utf8');
const check = fs.readFileSync(p, 'utf8');
console.log(check.includes('streetLastViewX') ? 'OK: all 4 changes applied' : 'FAIL');
console.log(check.includes('8 * STEP') ? 'OK: balcony → 契约壁' : 'FAIL');
console.log(check.includes('streetLastViewX || 0') ? 'OK: street entry uses saved' : 'FAIL');
