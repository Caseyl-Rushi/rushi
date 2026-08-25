const fs = require('fs');
const path = require('path');
const fp = path.resolve('integrated.html');
let s = fs.readFileSync(fp, 'utf8');

// #7: ESC key to close overlay - add after mouseleave listener
s = s.replace(
  "cv.addEventListener('mouseleave', () => { isDragging = false; });\n\n    // 滚轮",
  "cv.addEventListener('mouseleave', () => { isDragging = false; });\n\n    window.addEventListener('keydown', e => { if (e.key === 'Escape' && overlayMode) { overlayMode = null; overlayCells = []; overlayScale = 1; render(); } });\n\n    // 滚轮"
);

// #10: Move INTERIOR_ITEMS to module level
s = s.replace(
  "const INTERIOR_ITEMS = ['门口', '柜台', '货架', '窗户', '工作台', '桌子', '椅子', '角落', '灯'];\n  // Canvas 对话气泡",
  "  // Canvas 对话气泡"
);
s = s.replace(
  "const FG = (() => {",
  "const INTERIOR_ITEMS = ['门口', '柜台', '货架', '窗户', '工作台', '桌子', '椅子', '角落', '灯'];\n\n" +
  "const FG = (() => {"
);

fs.writeFileSync(fp, s, 'utf8');
console.log('OK');
