const fs = require('fs');
const p = 'A:/如是AI/shamayin/nuwa-2.0/live/integrated.html';
let s = fs.readFileSync(p, 'utf8');

// Fix: swap calcCellSize and viewX/Y, add guard
const oldSwap = "if (sceneMode === 'street') { viewX = streetLastViewX || 0; viewY = streetLastViewY || 0; }\n    if (sceneMode === 'balcony') { viewX = 8 * STEP; viewY = (16-1)*STEP/2; }\n    calcCellSize();";
const newSwap = "calcCellSize();\n    if (sceneMode === 'street') { viewX = streetLastViewX || 0; viewY = streetLastViewY || 0; }\n    if (sceneMode === 'balcony' && prev === 'street') { viewX = 8 * STEP; viewY = (16-1)*STEP/2; }";

s = s.replace(oldSwap, newSwap);

fs.writeFileSync(p, s, 'utf8');
console.log(s.includes("prev === 'street'") ? 'OK' : 'FAIL');
