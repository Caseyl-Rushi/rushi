const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// Change expand to add 16 extra wrap columns
// Find: COLS = 64 and add 16 more
s = s.replace(
  "const EDGE_TOP = 4, EDGE_BOT = 4, COLS = 64, ROWS = 16 + EDGE_TOP + EDGE_BOT, SEG = 16;",
  "const EDGE_TOP = 4, EDGE_BOT = 4, WRAP = 16, COLS = 64 + WRAP, ROWS = 16 + EDGE_TOP + EDGE_BOT, SEG = 16;"
);

// Make edge rows span all COLS (including wrap columns)
// The wall label for wrap columns: col % 64 mapped to wall
s = s.replace(
  /const wallIdx = Math\.floor\(c \/ SEG\);/g,
  "const wallIdx = Math.floor((c % 64) / SEG);"
);

// Update BALCONY_COLS
s = s.replace("const BALCONY_COLS = 64,", "const BALCONY_COLS = 80,  // 64 + 16 wrap");

// Update requestViewport  
s = s.replace(
  "viewport: { width: 64, height: 24 }",
  "viewport: { width: 80, height: 24 }"
);

// Fix door detection (use col % 64)
s = s.replace(
  /Math\.floor\(viewX \/ \(colWidth \* STEP\)\);/g,
  "Math.floor((viewX % (64 * STEP)) / (colWidth * STEP));"
);

// Centering: 契約壁 center = 16 + 8 = 24 (within the 64-col ring)
s = s.replace(
  "viewX = (16 + 8) * STEP;",
  "viewX = (16 + 8) * STEP;"
);

fs.writeFileSync(p, s, 'utf8');
console.log('OK');
