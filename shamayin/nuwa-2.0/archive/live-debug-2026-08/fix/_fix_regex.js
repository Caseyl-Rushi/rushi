const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// Use regex to find the line pattern, regardless of whitespace
s = s.replace(
  /if \(sceneMode === 'street'\) \{ viewX = streetLastViewX \|\| 0; viewY = streetLastViewY \|\| 0; \}\s+if \(sceneMode === 'balcony'\) \{ viewX = 8 \* STEP; viewY = \(16-1\)\*STEP\/2; \}\s+calcCellSize\(\);/,
  "calcCellSize();\n    if (sceneMode === 'street') { viewX = streetLastViewX || 0; viewY = streetLastViewY || 0; }\n    if (sceneMode === 'balcony' && prev === 'street') { viewX = 8 * STEP; viewY = (16-1)*STEP/2; }"
);

fs.writeFileSync(p, s, 'utf8');
console.log(fs.readFileSync(p, 'utf8').includes("prev === 'street'") ? 'OK' : 'FAIL');
