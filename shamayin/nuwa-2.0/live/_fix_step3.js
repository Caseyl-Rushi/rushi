const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// Add WRAP=16 extra columns
s = s.replace(
  "const EDGE_TOP = 4, EDGE_BOT = 4, ROWS = 16 + EDGE_TOP + EDGE_BOT, COLS = 64, SEG = 16;",
  "const EDGE_TOP = 4, EDGE_BOT = 4, WRAP = 16, ROWS = 16 + EDGE_TOP + EDGE_BOT, COLS = 64 + WRAP, SEG = 16;"
);

// For wall index in both edge and wall blocks, use c % 64
s = s.replace(/Math\.floor\(c \/ SEG\);/g, "Math.floor((c % 64) / SEG);");

// Update BALCONY_COLS to include wrap
s = s.replace("const BALCONY_COLS = 64,", "const BALCONY_COLS = 80,  // 64 + 16 wrap");

// Update requestViewport to include wrap
s = s.replace("viewport: { width: 64, height: 24 }", "viewport: { width: 80, height: 24 }");

fs.writeFileSync(p, s, 'utf8');
const check = fs.readFileSync(p, 'utf8');
console.log(check.includes('WRAP = 16') ? 'OK' : 'FAIL');
