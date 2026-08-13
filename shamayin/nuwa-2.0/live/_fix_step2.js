const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// Change edge from horizontal (columns) to vertical (rows)
s = s.replace(
  "const ROWS = 16, EDGE = 8, COLS = 64 + EDGE * 2, SEG = 16;",
  "const EDGE_TOP = 4, EDGE_BOT = 4, ROWS = 16 + EDGE_TOP + EDGE_BOT, COLS = 64, SEG = 16;"
);
s = s.replace(
  "if (c < EDGE || c >= COLS - EDGE) {",
  "if (r < EDGE_TOP || r >= ROWS - EDGE_BOT) {"
);
s = s.replace(
  "const nearLabel = c < EDGE ? WALL_LABELS[0] : WALL_LABELS[3];",
  "const wallIdx = Math.floor(c / SEG); const label = WALL_LABELS[wallIdx];"
);
s = s.replace(
  "const id = 'b_' + r + '_e' + c;",
  "const id = 'b_e' + r + '_' + c;"
);
s = s.replace(
  "const attached = { terrain: 'edge', npc: null, label: nearLabel, subtype: 'edge' }",
  "const attached = { terrain: 'edge', npc: null, label, subtype: 'edge' }"
);
s = s.replace(
  "const wallIdx = Math.floor((c - EDGE) / SEG);",
  "const wallIdx = Math.floor(c / SEG);"
);
s = s.replace(
  "const pos = (c - EDGE) % SEG;",
  "const pos = c % SEG;"
);

// Update BALCONY constants
s = s.replace("const BALCONY_COLS = 80,", "const BALCONY_COLS = 64,");
s = s.replace("BALCONY_ROWS = 16;", "BALCONY_ROWS = 24;");

// Update requestViewport
s = s.replace("viewport: { width: 80, height: 16 }", "viewport: { width: 64, height: 24 }");

// Update centering: 契约壁 center = 16+8=24 (no edge offset needed)
s = s.replace("viewX = (8 + 16 + 8) * STEP;", "viewX = (16 + 8) * STEP;");

// Update wallIdx for door detection (no edge offset)
s = s.replace(
  "Math.floor((viewX - 8 * STEP) / (colWidth * STEP));",
  "Math.floor(viewX / (colWidth * STEP));"
);

// Update adsorption wallIdx same way
s = s.replace(
  /Math\.floor\(\(viewX - 8 \* STEP\) \/ \(colWidth \* STEP\)\);/g,
  "Math.floor(viewX / (colWidth * STEP));"
);

fs.writeFileSync(p, s, 'utf8');
console.log('OK');
