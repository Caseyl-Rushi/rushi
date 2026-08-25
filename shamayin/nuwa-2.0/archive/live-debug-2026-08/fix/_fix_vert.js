const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// 1. Expand: change edge from columns to rows
s = s.replace(
  "if (c < EDGE || c >= COLS - EDGE) {",
  "if (r < EDGE_TOP || r >= ROWS - EDGE_BOT) {"
);
s = s.replace(
  /\/\/ 呼吸边：最近墙面的延伸，暗一个色调\n            const nearLabel = c < EDGE \? WALL_LABELS\[0\] : WALL_LABELS\[3\];/,
  "const wallIdx = Math.floor(c / SEG); const label = WALL_LABELS[wallIdx];"
);
s = s.replace(
  "const attached = { terrain: 'edge', npc: null, label: nearLabel, subtype: 'edge' };",
  "const attached = { terrain: 'edge', npc: null, label, subtype: 'edge' };"
);

// 2. Remove EDGE from wall calculation
s = s.replace(
  /Math\.floor\(\(c - EDGE\) \/ SEG\)/g,
  "Math.floor(c / SEG)"
);
s = s.replace(
  /const pos = \(c - EDGE\) % SEG;/g,
  "const pos = c % SEG;"
);

// 3. BALCONY_COLS back to 64
s = s.replace("const BALCONY_COLS = 80,", "const BALCONY_COLS = 64,");

// 4. requestViewport back to 64
s = s.replace("viewport: { width: 80, height: 16 }", "viewport: { width: 64, height: 24 }");

// 5. wallIdx for door detection: remove EDGE offset
s = s.replace(
  "Math.floor((viewX - 8 * STEP) / (colWidth * STEP));",
  "Math.floor(viewX / (colWidth * STEP));"
);

// 6. BALCONY_ROWS = 24
s = s.replace("BALCONY_ROWS = 16;", "BALCONY_ROWS = 24;");

// 7. Pan vertical clamp: (24-1)*STEP = 23*STEP
s = s.replace(
  "Math.min((BALCONY_ROWS - 1) * STEP, viewY)",
  "Math.min((BALCONY_ROWS - 1) * STEP, viewY)"
);
s = s.replace(
  "viewY = Math.max(0, Math.min((BALCONY_ROWS",
  "viewY = Math.max(0, Math.min((BALCONY_ROWS"
);

// 8. Centering: use EDGE_TOP offset for 契约壁 center
// 契约壁 (wallIdx 1): columns 16-31, center at 16+8=24
s = s.replace(
  "viewX = (8 + 16 + 8) * STEP;  // 首次登录→契约壁中心(8边+16工面+8契面)",
  "viewX = (16 + 8) * STEP;  // 契约壁中心(16+8列)"
);
s = s.replace(
  "viewX = (8 + 16 + 8) * STEP; viewY = (16-1)*STEP/2; }  // 回契约壁中心",
  "viewX = (16 + 8) * STEP; viewY = (24-1)*STEP/2; }  // 契约壁(含上边)"
);

fs.writeFileSync(p, s, 'utf8');
console.log('OK');
