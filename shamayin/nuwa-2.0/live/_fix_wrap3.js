const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// 1. Expand: COLS 64→80, wallIdx % 64
s = s.replace(
  "const EDGE_TOP = 4, EDGE_BOT = 4, ROWS = 16 + EDGE_TOP + EDGE_BOT, COLS = 64, SEG = 16;",
  "const EDGE_TOP = 4, EDGE_BOT = 4, ROWS = 16 + EDGE_TOP + EDGE_BOT, WRAP = 16, COLS = 64 + WRAP, SEG = 16;  // 80 列（16 wrap 无缝）"
);
s = s.replace(
  "const wallIdx = Math.floor(c / SEG);",
  "const wallIdx = Math.floor((c % 64) / SEG);  // wrap 列 %64 取值"
);

// 2. BALCONY_COLS 64→80
s = s.replace("const BALCONY_COLS = 64, BALCONY_ROWS = 24;", "const BALCONY_COLS = 80, BALCONY_ROWS = 24;  // 64 + 16 wrap");

// 3. requestViewport width 64→80
s = s.replace("viewport: { width: 64, height: 24 }", "viewport: { width: 80, height: 24 }");

// 4. Door detection: viewX % (64*STEP) / (colWidth*STEP)
s = s.replace(/Math\.floor\(viewX \/ \(colWidth \* STEP\)\);/g, "Math.floor((viewX % (64 * STEP)) / (colWidth * STEP));");

// 5. SmoothZoom wallIdx same fix
s = s.replace(/Math\.floor\(\(viewX - 8 \* STEP\) \/ \(colWidth \* STEP\)\);/g, "Math.floor((viewX % (64 * STEP) - 8 * STEP) / (colWidth * STEP));");
s = s.replace(/Math\.floor\(viewX \/ \(colWidth \* STEP\)\);/g, "Math.floor((viewX % (64 * STEP)) / (colWidth * STEP));");

fs.writeFileSync(p, s, 'utf8');
console.log('OK');
